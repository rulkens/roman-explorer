"""The bench's measures, each image against NASA's per region, in OKLab (L, a, b unscaled; the report scales).

Every function is pure: arrays in, a dict of floats out. A region under MIN_REGION_PX pixels yields None.
"""
import numpy as np
from scipy import ndimage as ndi

from metrics_constants import (BANDS, HUE_MIN_CHROMA, MAD_SIGMA, MIN_REGION_PX, NOISE_SIGMA_PX, PLANE_CLIP_SIGMAS,
                               PLANE_ITERATIONS, TONE_PERCENTILES)


def spread(values):
    """Median, p10 and p90 of a sample: the bench never reports a lone mean."""
    p10, p50, p90 = np.percentile(values, [10, 50, 90])
    return {'median': float(p50), 'p10': float(p10), 'p90': float(p90)}


def hue_difference(ab_ours, ab_ref):
    """|hue angle ours − NASA's|, degrees in 0..180, per row of (n, 2) ab pairs."""
    d = np.arctan2(ab_ours[:, 1], ab_ours[:, 0]) - np.arctan2(ab_ref[:, 1], ab_ref[:, 0])
    return np.abs(np.degrees(np.angle(np.exp(1j * d))))


def noise(channels, mask):
    """Robust sigma of the fine residual: MAD-scaled median of |x − G2(x)|, the vector norm over channels."""
    residual = np.stack([c - ndi.gaussian_filter(c, NOISE_SIGMA_PX) for c in channels], -1)[mask]
    return MAD_SIGMA * float(np.median(np.linalg.norm(residual, axis=-1)))


def noise_ratio(lab_ours, lab_ref, mask, chroma):
    """Grain, ours / NASA's: luma noise from L, chroma noise from (a, b)."""
    if mask.sum() < MIN_REGION_PX:
        return None
    pick = (lambda lab: [lab[..., 1], lab[..., 2]]) if chroma else (lambda lab: [lab[..., 0]])
    ours, ref = noise(pick(lab_ours), mask), noise(pick(lab_ref), mask)
    return {'ours': ours, 'nasa': ref, 'ratio': ours / max(ref, 1e-9)}


def colour_match(ab_ours, ab_ref):
    """ΔE_ab and hue difference per sample (hue where both are coloured), and chroma ours / NASA's."""
    chroma_ours, chroma_ref = np.hypot(*ab_ours.T), np.hypot(*ab_ref.T)
    coloured = (chroma_ours > HUE_MIN_CHROMA) & (chroma_ref > HUE_MIN_CHROMA)
    return {
        'count': int(len(ab_ours)),
        'deltaE': spread(np.hypot(*(ab_ours - ab_ref).T)),
        'hue': spread(hue_difference(ab_ours[coloured], ab_ref[coloured])) if coloured.sum() else None,
        'chromaRatio': float(np.median(chroma_ours) / max(np.median(chroma_ref), 1e-9)),
    }


def star_colour(lab_ours, lab_ref, ring_labels):
    """Each star's ring colour (mean ab over its ring), ours against NASA's, over the stars."""
    index = np.unique(ring_labels[ring_labels > 0])
    if len(index) < 3:
        return None
    ring_ab = lambda lab: np.stack([ndi.mean(lab[..., k], ring_labels, index) for k in (1, 2)], -1)
    return colour_match(ring_ab(lab_ours), ring_ab(lab_ref))


def pixel_colour(lab_ours, lab_ref, mask):
    """Per-pixel colour match inside a region (dust lanes)."""
    if mask.sum() < MIN_REGION_PX:
        return None
    return colour_match(lab_ours[..., 1:][mask], lab_ref[..., 1:][mask])


def colour_offset(lab_ours, lab_ref, mask):
    """Median ab offset ours − NASA's: its components, length and hue direction (degrees)."""
    if mask.sum() < MIN_REGION_PX:
        return None
    da, db = np.median(lab_ours[..., 1][mask] - lab_ref[..., 1][mask]), np.median(lab_ours[..., 2][mask] - lab_ref[..., 2][mask])
    return {'da': float(da), 'db': float(db), 'length': float(np.hypot(da, db)), 'hueDeg': float(np.degrees(np.arctan2(db, da)))}


def plane(values, mask, px_per_deg):
    """Robust plane c + gx·x + gy·y over the mask (x, y degrees from the centre, y up): offset and slope per degree."""
    h, w = values.shape
    yy, xx = np.mgrid[0:h, 0:w]
    x, y, v = ((xx - w / 2) / px_per_deg)[mask], ((h / 2 - yy) / px_per_deg)[mask], values[mask]
    keep = np.ones(v.shape, bool)
    for _ in range(PLANE_ITERATIONS):
        a = np.c_[np.ones(keep.sum()), x[keep], y[keep]]
        coef = np.linalg.lstsq(a, v[keep], rcond=None)[0]
        residual = v - (coef[0] + coef[1] * x + coef[2] * y)
        keep = np.abs(residual) < PLANE_CLIP_SIGMAS * MAD_SIGMA * np.median(np.abs(residual[keep])) + 1e-9
    return coef


def gradient(lab, mask, px_per_deg, fov_deg):
    """One image's large-scale cast over its background: per channel offset and slope/deg; ab change across the frame."""
    if mask.sum() < MIN_REGION_PX:
        return None
    fits = {name: plane(lab[..., k], mask, px_per_deg) for k, name in enumerate('Lab')}
    out = {name: {'offset': float(c[0]), 'slopePerDeg': float(np.hypot(c[1], c[2]))} for name, c in fits.items()}
    # The ab vector's change from one side of the frame to the other, along the steepest direction.
    jacobian = np.array([fits['a'][1:], fits['b'][1:]])
    out['abAcrossFrame'] = float(np.linalg.norm(jacobian, 2) * fov_deg)
    return out


def detail(lab_ours, lab_ref, mask):
    """Band-pass energy of L (RMS of a difference of Gaussians), ours / NASA's, per band."""
    if mask.sum() < MIN_REGION_PX:
        return None
    def energy(luma, s1, s2):
        return float(np.sqrt(np.mean((ndi.gaussian_filter(luma, s1) - ndi.gaussian_filter(luma, s2))[mask] ** 2)))
    return {band: energy(lab_ours[..., 0], *s) / max(energy(lab_ref[..., 0], *s), 1e-9) for band, s in BANDS.items()}


def tone(lab_ours, lab_ref, mask):
    """L at TONE_PERCENTILES, ours − NASA's."""
    if mask.sum() < MIN_REGION_PX:
        return None
    ours, ref = (np.percentile(lab[..., 0][mask], TONE_PERCENTILES) for lab in (lab_ours, lab_ref))
    return {f'p{p}': float(o - r) for p, o, r in zip(TONE_PERCENTILES, ours, ref)}
