"""`score.py --self-test`: the registration maths on synthetic stars and the measures on synthetic images.

Expectations are derived by hand in each check's comment, not read back from the code under test.
"""
import numpy as np
from skimage.transform import AffineTransform

import measures as M
from colour import oklab
from register import detect_stars, icp

RNG = np.random.default_rng(7)
SHAPE = (400, 600)


def star_field(positions, flux):
    """Gaussian stars (sigma 1.2 px) on a faint noisy sky."""
    yy, xx = np.mgrid[0:SHAPE[0], 0:SHAPE[1]]
    image = 0.05 + 0.002 * RNG.standard_normal(SHAPE)
    for (x, y), f in zip(positions, flux):
        window = (slice(max(int(y) - 6, 0), int(y) + 7), slice(max(int(x) - 6, 0), int(x) + 7))
        image[window] += f * np.exp(-((xx[window] - x) ** 2 + (yy[window] - y) ** 2) / (2 * 1.2 ** 2))
    return image


def lab_field(sigma_ab, sigma_l=0.004):
    lab = np.zeros(SHAPE + (3,))
    lab[..., 0] = 0.3 + sigma_l * RNG.standard_normal(SHAPE)
    lab[..., 1:] = sigma_ab * RNG.standard_normal(SHAPE + (2,))
    return lab


def check_registration(report):
    positions = RNG.uniform([20, 20], [SHAPE[1] - 20, SHAPE[0] - 20], (300, 2))
    flux = RNG.uniform(0.2, 1.0, 300)
    valid = np.ones(SHAPE, bool)
    ref_stars = detect_stars(star_field(positions, flux), valid, 400)
    _, residual, _ = icp(ref_stars, ref_stars)
    report('an identical pair registers at residual < 0.1 px', residual < 0.1, f'{residual:.4f} px')
    # Ours is NASA's moved by (2.3, -1.7) px and turned 0.2 deg: the fit must map our stars back within 0.1 px.
    moved = AffineTransform(rotation=np.radians(0.2), translation=(2.3, -1.7))
    ours_stars = detect_stars(star_field(moved(positions), flux), valid, 400)
    model, residual, pairs = icp(ours_stars, ref_stars)
    error = np.median(np.hypot(*(model(moved(positions)) - positions).T))
    report('a shifted, turned pair maps back within 0.1 px', error < 0.1 and residual < 0.1,
           f'true error {error:.4f} px, residual {residual:.4f} px, {pairs} pairs')


def check_measures(report):
    px_per_deg = 1000
    ref = lab_field(0.004)
    ours = ref.copy()
    # A known ab plane: a rises 0.05 per degree to the right (x), b falls 0.02 per degree upward; plus chroma noise
    # sigma 0.008 per channel on top of NASA's 0.004, so the noise ratio is sqrt(0.004² + 0.008²) / 0.004 = 2.236.
    yy, xx = np.mgrid[0:SHAPE[0], 0:SHAPE[1]]
    ours[..., 1] += 0.05 * (xx - SHAPE[1] / 2) / px_per_deg
    ours[..., 2] -= 0.02 * (SHAPE[0] / 2 - yy) / px_per_deg
    ours[..., 1:] += 0.008 * RNG.standard_normal(SHAPE + (2,))
    everywhere = np.ones(SHAPE, bool)
    g = M.gradient(ours, everywhere, px_per_deg, 0.6)
    report('the cast slope recovers the a plane (10 %)', abs(g['a']['slopePerDeg'] - 0.05) < 0.005, f"{g['a']['slopePerDeg']:.4f}/deg")
    report('the cast slope recovers the b plane (10 %)', abs(g['b']['slopePerDeg'] - 0.02) < 0.002, f"{g['b']['slopePerDeg']:.4f}/deg")
    # Across 0.6 deg the ab vector changes by the steeper slope (0.05/deg) times 0.6: 0.03.
    report('ab across the frame is the steepest change times the fov', abs(g['abAcrossFrame'] - 0.03) < 0.003, f"{g['abAcrossFrame']:.4f}")
    flat = M.gradient(ref, everywhere, px_per_deg, 0.6)
    report("NASA's flat field shows no slope", flat['abAcrossFrame'] < 0.001, f"{flat['abAcrossFrame']:.5f}")
    ratio = M.noise_ratio(ours, ref, everywhere, chroma=True)['ratio']
    report('the chroma noise ratio recovers the added noise (10 %)', abs(ratio - 2.236) < 0.224, f'{ratio:.3f}')
    luma = M.noise_ratio(ours, ref, everywhere, chroma=False)['ratio']
    report('luma noise untouched by chroma noise reads 1', abs(luma - 1) < 0.05, f'{luma:.3f}')
    shifted = ref.copy()
    shifted[..., 1] += 0.03
    shifted[..., 0] += 0.1
    offset = M.colour_offset(shifted, ref, everywhere)
    report('a constant cast reads as the offset, at hue 0 deg', abs(offset['da'] - 0.03) < 1e-9 and abs(offset['hueDeg']) < 1e-6, f"{offset}")
    tone = M.tone(shifted, ref, everywhere)
    report('a lift of 0.1 in L moves every tone percentile by 0.1', all(abs(v - 0.1) < 1e-9 for v in tone.values()), f'{tone}')
    contrast = ref.copy()
    contrast[..., 0] = 0.3 + 2 * (ref[..., 0] - 0.3)
    detail = M.detail(contrast, ref, everywhere)
    report('doubling L contrast doubles every band', all(abs(v - 2) < 1e-6 for v in detail.values()), f'{detail}')


def check_colour(report):
    labels = np.zeros(SHAPE, np.int32)
    labels[10:20, 10:20], labels[50:60, 50:60], labels[90:100, 90:100] = 1, 2, 3
    ref = lab_field(0)
    ours = ref.copy()
    ref[..., 1][labels > 0] = 0.1
    ours[..., 1][labels > 0] = 0.05
    # Every ring a = 0.1 at NASA, 0.05 here, b 0: ΔE 0.05, same hue, half the chroma.
    match = M.star_colour(ours, ref, labels)
    report('star colour: ΔE, hue and chroma ratio per star',
           abs(match['deltaE']['median'] - 0.05) < 1e-9 and match['hue']['median'] < 1e-6 and abs(match['chromaRatio'] - 0.5) < 1e-9,
           f"ΔE {match['deltaE']['median']:.3f}, chroma × {match['chromaRatio']:.3f}")
    # Reference values of OKLab (Ottosson): sRGB white is L 1, a = b = 0; pure red is (0.62796, 0.22486, 0.12585).
    lab = oklab(np.array([[[255, 255, 255], [255, 0, 0]]], np.uint8))[0]
    report('OKLab of white and red', np.allclose(lab, [[1, 0, 0], [0.62796, 0.22486, 0.12585]], atol=1e-4), f'{lab.round(5).tolist()}')


def run():
    failures = []

    def report(name, ok, detail):
        print(f"{'PASS' if ok else 'FAIL'}  {name}  ({detail})")
        if not ok:
            failures.append(name)
    check_registration(report)
    check_measures(report)
    check_colour(report)
    print(f'{"all passed" if not failures else f"{len(failures)} failed"}')
    return 1 if failures else 0
