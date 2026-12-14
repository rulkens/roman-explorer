"""Scores one frame folder of the press bench: `score.py <frame dir> [--baseline baseline.json]`, or `--self-test`.

The folder holds `ours.png` (the overlay, alpha = drawn) and `view.json` (pressBench.ts). Writes `ref.png` (NASA's
crop at our size), `ref-registered.png`, the report's PNGs, `score.json` and `report.md`.
"""
import importlib.util
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
_spec = importlib.util.spec_from_file_location('metrics_constants', HERE / 'metrics.constants.py')
sys.modules['metrics_constants'] = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(sys.modules['metrics_constants'])

import numpy as np  # noqa: E402
from PIL import Image  # noqa: E402
from scipy import ndimage as ndi  # noqa: E402
from skimage.transform import warp  # noqa: E402

import measures as M  # noqa: E402
from colour import oklab  # noqa: E402
from images import write_images  # noqa: E402
from metrics_constants import MASK_STARS, REGISTER_STARS, RESIDUAL_MAX_PX, STAR_WINDOW_PX  # noqa: E402
from register import detect_stars, icp  # noqa: E402
from regions import region_masks  # noqa: E402
from report import markdown  # noqa: E402


def reference_crop(path, rect, size):
    """NASA's JPEG cut to `rect` (fractions, y down) and resampled to `size`; JPEG draft decodes it shrunk first."""
    Image.MAX_IMAGE_PIXELS = None
    image = Image.open(path)
    full = image.size
    crop_w = (rect[2] - rect[0]) * full[0]
    image.draft('RGB', (int(full[0] * size[0] / crop_w), int(full[1] * size[0] / crop_w)))
    k = image.size[0] / full[0]
    box = tuple(v * full[i % 2] * k for i, v in enumerate(rect))
    return np.asarray(image.convert('RGB').resize(tuple(size), Image.LANCZOS, box=box))


def register(ours, ref, valid_ours):
    """NASA's crop warped onto our pixels by star ICP, its valid mask, and (model, residual, pairs) or None."""
    valid_ref = ndi.binary_erosion(ref.max(-1) > 0, iterations=2)
    stars_ours = detect_stars(oklab(ours)[..., 0], valid_ours, REGISTER_STARS)
    stars_ref = detect_stars(oklab(ref)[..., 0], valid_ref, REGISTER_STARS)
    fit = icp(stars_ours, stars_ref) if len(stars_ours) and len(stars_ref) else None
    if fit is None:
        return ref, valid_ref, None
    warped = warp(ref / 255, fit[0], output_shape=ref.shape[:2], order=1)
    inside = warp(valid_ref.astype(float), fit[0], output_shape=ref.shape[:2], order=0) > 0.5
    return np.rint(warped * 255).astype(np.uint8), inside, fit


def measure(lab_o, lab_r, masks, ring_labels, about):
    px_per_deg = about['size'][0] / about['view']['fovDeg']
    return {
        'noise': {kind: {region: M.noise_ratio(lab_o, lab_r, masks[region], kind == 'chroma')
                         for region in ('background', 'nebula')} for kind in ('luma', 'chroma')},
        'starColour': M.star_colour(lab_o, lab_r, ring_labels),
        'dustColour': M.pixel_colour(lab_o, lab_r, masks['dust']),
        'offset': {region: M.colour_offset(lab_o, lab_r, mask) for region, mask in masks.items()},
        'gradient': {name: M.gradient(lab, masks['background'], px_per_deg, about['view']['fovDeg'])
                     for name, lab in (('ours', lab_o), ('nasa', lab_r))},
        'detail': {region: M.detail(lab_o, lab_r, masks[region]) for region in ('nebula', 'dust', 'stars')},
        'tone': {region: M.tone(lab_o, lab_r, mask) for region, mask in masks.items()},
    }


def score(folder, baseline_path):
    about = json.loads((folder / 'view.json').read_text())
    rgba = np.asarray(Image.open(folder / 'ours.png').convert('RGBA'))
    valid_ours = rgba[..., 3] == 255
    ours = np.where(valid_ours[..., None], rgba[..., :3], 0).astype(np.uint8)
    ref = reference_crop(about['refPath'], about['rect'], about['size'])
    Image.fromarray(ref).save(folder / 'ref.png')
    registered, valid_ref, fit = register(ours, ref, valid_ours)
    result = {'key': about['key'], 'registration': {'residualPx': fit and fit[1], 'pairs': fit[2] if fit else 0}}
    result['registered'] = bool(fit) and fit[1] <= RESIDUAL_MAX_PX
    files = {}
    if result['registered']:
        Image.fromarray(registered).save(folder / 'ref-registered.png')
        valid = ndi.binary_erosion(valid_ours & valid_ref, iterations=STAR_WINDOW_PX)
        lab_o, lab_r = oklab(ours), oklab(registered)
        masks, ring_labels = region_masks(lab_r, valid, detect_stars(lab_r[..., 0], valid, MASK_STARS))
        result['regionPx'] = {name: int(mask.sum()) for name, mask in masks.items()}
        result['metrics'] = measure(lab_o, lab_r, masks, ring_labels, about)
        files = write_images(folder, ours, registered, valid, lab_o, lab_r, masks)
    else:
        Image.fromarray(np.concatenate([ours, ref], 1)).save(folder / 'side-by-side.png')
    (folder / 'score.json').write_text(json.dumps(result, indent=1))
    baseline = json.loads(Path(baseline_path).read_text()).get(about['key']) if baseline_path and Path(baseline_path).exists() else None
    (folder / 'report.md').write_text(markdown(about, result, files, baseline))
    reg = result['registration']
    print(f"{about['key']}: residual {reg['residualPx'] if reg['residualPx'] is None else round(reg['residualPx'], 3)} px over {reg['pairs']} pairs"
          f"{'' if result['registered'] else ', NOT registered'}")
    return 0


if __name__ == '__main__':
    if sys.argv[1:] == ['--self-test']:
        from selftest import run
        sys.exit(run())
    args = sys.argv[1:]
    baseline_arg = args[args.index('--baseline') + 1] if '--baseline' in args else None
    sys.exit(score(Path(args[0]), baseline_arg))
