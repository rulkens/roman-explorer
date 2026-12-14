"""Star ICP: our render and NASA's JPEG, framed on the same footprint, matched star to star.

Starts from the identity (the render is framed on the reference), pairs each of our stars with its mutually nearest
reference star under a shrinking tolerance, fits an affine, then an order-2 polynomial once enough pairs exist
(our sky is AIT, NASA's TAN), trimming the worst pairs each round. The residual is the median pair distance, px.
"""
import numpy as np
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
from skimage.transform import AffineTransform, PolynomialTransform

from metrics_constants import (ICP_MIN_PAIRS, ICP_POLY_FROM_TOL, ICP_POLY_MIN_PAIRS, ICP_TOLERANCES, ICP_TRIM,
                               MAD_SIGMA, STAR_DOG_PX, STAR_SIGMAS, STAR_WINDOW_PX)


def highpass(luma):
    """A difference of Gaussians: the small one drops single-pixel grain, which outnumbers stars in a noisy render."""
    return ndi.gaussian_filter(luma, STAR_DOG_PX[0]) - ndi.gaussian_filter(luma, STAR_DOG_PX[1])


def detect_stars(luma, valid, limit):
    """(n, 2) star positions [x, y] (sub-pixel), brightest first: local peaks of the high-pass above STAR_SIGMAS."""
    hp = highpass(luma)
    hp[~ndi.binary_erosion(valid, iterations=STAR_WINDOW_PX)] = 0
    sigma = MAD_SIGMA * np.median(np.abs(hp[valid] - np.median(hp[valid])))
    peaks = np.argwhere((hp == ndi.maximum_filter(hp, STAR_WINDOW_PX)) & (hp > STAR_SIGMAS * max(sigma, 1e-6)))
    peaks = peaks[np.argsort(-hp[peaks[:, 0], peaks[:, 1]])][:limit]
    return np.array([subpixel(hp, y, x) for y, x in peaks]).reshape(-1, 2)


def subpixel(hp, y, x):
    """The peak's [x, y] refined by a parabola through it and its neighbours on each axis."""
    def offset(m, c, p):
        d = m - 2 * c + p
        return 0.0 if d >= 0 else 0.5 * (m - p) / d
    return [x + offset(hp[y, x - 1], hp[y, x], hp[y, x + 1]), y + offset(hp[y - 1, x], hp[y, x], hp[y + 1, x])]


def fit(src, dst, polynomial):
    if polynomial:
        return PolynomialTransform.from_estimate(src, dst, order=2)
    return AffineTransform.from_estimate(src, dst)


def icp(ours, ref):
    """Transform mapping our px to reference px, the median residual (px) and the pairs used; None if too few."""
    model = AffineTransform()
    tree = cKDTree(ref)
    back = lambda: cKDTree(model(ours)).query(ref)[1]
    result = None
    for tol in ICP_TOLERANCES:
        dist, j = tree.query(model(ours))
        # Mutual nearest neighbours only: a spurious peak beside a real star cannot steal its pair.
        ok = (dist < tol) & (back()[j] == np.arange(len(ours)))
        if ok.sum() < ICP_MIN_PAIRS:
            return result
        src, dst = ours[ok], ref[j[ok]]
        polynomial = tol <= ICP_POLY_FROM_TOL and ok.sum() >= ICP_POLY_MIN_PAIRS
        model = fit(src, dst, polynomial)
        if not model:
            return result
        residual = np.hypot(*(model(src) - dst).T)
        keep = residual <= np.quantile(residual, 1 - ICP_TRIM)
        model = fit(src[keep], dst[keep], polynomial)
        if not model:
            return result
        result = (model, float(np.median(np.hypot(*(model(src[keep]) - dst[keep]).T))), int(keep.sum()))
    return result
