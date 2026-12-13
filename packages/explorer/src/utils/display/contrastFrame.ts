import { DEG } from '@roman-explorer/data/skycells.constants';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { ContrastFrame } from '../../@types/overlay/ContrastFrame';
import type { OverlayView } from '../../@types/overlay/OverlayView';
import {
    ARCSEC_PER_DEG,
    CONTRAST_MIN_PX,
    CONTRAST_PAD_SIGMAS,
    CONTRAST_SIZE_STEP,
    CONTRAST_TAPS,
} from './display.constants';

/**
 * Local contrast's base view for `view`: same centre and rotation, its pixel max(σ / CONTRAST_TAPS, CONTRAST_MIN_PX
 * screen px), padded by CONTRAST_PAD_SIGMAS σ per side. Worked in projection.wgsl's AIT plane, where clip space is
 * linear for every fov and a unit is √2 rad at the centre; aitoffRef(fov / 2) there is 2√2 sin(fov / 8), the
 * view's half width in plane units, so the base's fov follows in closed form and the uv map is exact.
 */
export function contrastFrame(view: OverlayView, radiusArcsec: number): ContrastFrame {
    const { centre, rotationDeg, fovDeg, size, dpr } = view;
    // The canvas frameLoop sizes, whose pixels the output pass's fragment coordinates count.
    const [width, height] = size.map((s) => Math.round(s * dpr));
    const halfWidth = 2 * Math.SQRT2 * Math.sin((fovDeg * DEG) / 8);
    // skyToClip scales y by the CSS aspect.
    const halfHeight = (halfWidth * size[1]) / size[0];
    const sigma = (radiusArcsec / ARCSEC_PER_DEG) * DEG * Math.SQRT1_2;
    const pixel = Math.max(sigma / CONTRAST_TAPS, (CONTRAST_MIN_PX * 2 * halfWidth) / width);
    const pad = CONTRAST_PAD_SIGMAS * sigma;
    const baseSize = [halfWidth, halfHeight].map(
        (half) => Math.ceil((2 * (half + pad)) / pixel / CONTRAST_SIZE_STEP) * CONTRAST_SIZE_STEP,
    ) as Vec2;
    // How much of the base's half extent the screen's covers.
    const kx = halfWidth / ((baseSize[0] * pixel) / 2);
    const ky = halfHeight / ((baseSize[1] * pixel) / 2);
    const baseFov = (8 * Math.asin((baseSize[0] * pixel) / 2 / (2 * Math.SQRT2))) / DEG;
    return {
        view: { centre, rotationDeg, fovDeg: baseFov, size: baseSize, dpr: 1 },
        uvScale: [kx / width, ky / height],
        uvOffset: [(1 - kx) / 2, (1 - ky) / 2],
        sigmaPx: sigma / pixel,
    };
}
