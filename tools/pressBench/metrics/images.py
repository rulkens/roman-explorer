"""The report's pictures: side by side, colour difference, region masks, cast maps and detail crops."""
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

from metrics_constants import CAST_GAIN, CAST_SMOOTH_PX, CROP_PX, CROP_ZOOM, DIFF_FULL_SCALE, MASK_COLOURS, MIN_REGION_PX


def save(array, path):
    Image.fromarray(np.clip(array, 0, 255).astype(np.uint8)).save(path)


def beside(left, right):
    gap = np.zeros((left.shape[0], 8, 3), np.uint8)
    return np.concatenate([left, gap, right], 1)


def cast_map(rgb, valid):
    """Large-scale hue only: a heavy blur (normalised by coverage), each pixel's chroma stretched about its grey."""
    weight = ndi.gaussian_filter(valid.astype(float), CAST_SMOOTH_PX) + 1e-6
    blur = np.stack([ndi.gaussian_filter(rgb[..., k] * valid, CAST_SMOOTH_PX) for k in range(3)], -1) / weight[..., None]
    grey = blur.mean(-1, keepdims=True)
    return np.where(valid[..., None], 128 + CAST_GAIN * (blur - grey), 0)


def densest_window(mask):
    """Top-left corner of the CROP_PX window holding most of the mask."""
    h, w = mask.shape
    density = ndi.uniform_filter(mask.astype(float), CROP_PX)
    half = CROP_PX // 2
    inner = density[half:h - half, half:w - half]
    if inner.size == 0:
        return 0, 0
    y, x = np.unravel_index(np.argmax(inner), inner.shape)
    return int(y), int(x)


def write_images(folder, ours, ref, valid, lab_ours, lab_ref, masks):
    """Writes the PNGs into `folder`; returns {name: file} of what was written."""
    files = {'side by side': 'side-by-side.png', 'colour difference (ab)': 'diff.png',
             'regions': 'regions.png', 'cast (large-scale hue)': 'cast.png'}
    save(beside(ours, ref), folder / files['side by side'])
    delta = np.hypot(*(lab_ours[..., 1:] - lab_ref[..., 1:]).transpose(2, 0, 1))
    save(np.where(valid, 255 * delta / DIFF_FULL_SCALE, 0)[..., None].repeat(3, -1), folder / files['colour difference (ab)'])
    overlay = ref * 0.35
    for name, colour in MASK_COLOURS.items():
        overlay[masks[name]] = colour
    save(overlay, folder / files['regions'])
    save(beside(cast_map(ours, valid), cast_map(ref, valid)), folder / files['cast (large-scale hue)'])
    for name in ('rings', 'dust', 'nebula', 'background'):
        if masks[name].sum() < MIN_REGION_PX:
            continue
        y, x = densest_window(masks[name])
        crop = lambda img: np.kron(img[y:y + CROP_PX, x:x + CROP_PX], np.ones((CROP_ZOOM, CROP_ZOOM, 1)))
        files[f'crop: {name}'] = f'crop-{name}.png'
        save(beside(crop(ours), crop(ref)), folder / files[f'crop: {name}'])
    return files
