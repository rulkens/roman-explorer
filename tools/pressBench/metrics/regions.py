"""Region masks from the registered reference: stars, the rings around them, dust lanes, bright nebula, background.

Computed on NASA's image, not ours, so a defect in our render cannot move the region it is measured in. Every
mask is limited to `valid`: pixels both images draw.
"""
import numpy as np
from scipy import ndimage as ndi

from metrics_constants import (BACKGROUND_PERCENTILE, CORE_RADIUS_PX, CORE_WINDOW_PX, DUST_BIN, DUST_MAD_K, DUST_MEDIAN_PX,
                               ENVELOPE_PERCENTILE, ENVELOPE_SMOOTH_PX, NEBULA_PERCENTILE, NEBULA_SMOOTH_PX,
                               NOISE_SIGMA_PX, RING_RADII)
from register import highpass


def core_radius(hp, x, y):
    """A star's core radius, px: the disc whose area is the high-pass pixels above half the peak's height."""
    h = CORE_WINDOW_PX // 2
    window = hp[max(y - h, 0):y + h + 1, max(x - h, 0):x + h + 1]
    area = np.count_nonzero(window > hp[y, x] / 2)
    return float(np.clip(np.sqrt(area / np.pi), *CORE_RADIUS_PX))


def star_labels(luma, stars):
    """Per pixel, the 1-based index of the star whose core (`cores`) or ring (`rings`) holds it; 0 elsewhere.

    Faintest first, so a bright star's core and ring win where two overlap.
    """
    hp = highpass(luma)
    shape = luma.shape
    cores = np.zeros(shape, np.int32)
    rings = np.zeros(shape, np.int32)
    for index in range(len(stars) - 1, -1, -1):
        x, y = np.rint(stars[index]).astype(int)
        r = core_radius(hp, x, y)
        reach = int(np.ceil(RING_RADII[1] * r))
        y0, y1, x0, x1 = max(y - reach, 0), min(y + reach + 1, shape[0]), max(x - reach, 0), min(x + reach + 1, shape[1])
        yy, xx = np.mgrid[y0:y1, x0:x1]
        d = np.hypot(xx - stars[index][0], yy - stars[index][1])
        rings[y0:y1, x0:x1][(d > RING_RADII[0] * r) & (d <= RING_RADII[1] * r)] = index + 1
        cores[y0:y1, x0:x1][d <= r] = index + 1
    rings[cores > 0] = 0
    return cores, rings


def local_median_mad(luma):
    small = luma[::DUST_BIN, ::DUST_BIN]
    size = DUST_MEDIAN_PX // DUST_BIN
    median = ndi.median_filter(small, size)
    mad = ndi.median_filter(np.abs(small - median), size)
    up = lambda img: np.kron(img, np.ones((DUST_BIN, DUST_BIN)))[:luma.shape[0], :luma.shape[1]]
    return up(median), up(mad)


def region_masks(lab, valid, stars):
    """{region: bool mask} and the ring labels (per-star colour reads them)."""
    luma = lab[..., 0]
    cores, rings = star_labels(luma, stars)
    starry = (cores > 0) | (rings > 0)
    smooth = ndi.gaussian_filter(luma, NEBULA_SMOOTH_PX)
    envelope = ndi.gaussian_filter(luma, ENVELOPE_SMOOTH_PX)
    envelope = envelope > np.percentile(envelope[valid], ENVELOPE_PERCENTILE)
    median, mad = local_median_mad(luma)
    lane = median - ndi.gaussian_filter(luma, NOISE_SIGMA_PX) > DUST_MAD_K * np.maximum(mad, 1e-4)
    dust = lane & envelope & ~starry & valid
    masks = {
        'stars': (cores > 0) & valid,
        'rings': (rings > 0) & valid,
        'dust': dust,
        'nebula': (smooth > np.percentile(smooth[valid], NEBULA_PERCENTILE)) & ~starry & ~dust & valid,
        'background': (smooth < np.percentile(smooth[valid], BACKGROUND_PERCENTILE)) & ~starry & ~dust & valid,
    }
    return masks, np.where(valid, rings, 0)
