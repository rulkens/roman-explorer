"""sRGB as seen (8-bit) to OKLab: the bench compares images in a perceptual space."""
import numpy as np

from metrics_constants import OKLAB_M1, OKLAB_M2


def oklab(rgb8):
    """(H, W, 3) uint8 sRGB to (H, W, 3) float OKLab: L in 0..1, a and b about ±0.3."""
    c = rgb8.astype(np.float64) / 255
    linear = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    return np.cbrt(linear @ np.array(OKLAB_M1).T) @ np.array(OKLAB_M2).T
