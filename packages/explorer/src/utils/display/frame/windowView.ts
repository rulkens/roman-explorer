import { DEG } from '@roman-explorer/data/skycells.constants';
import type { PixelWindow } from '../../../@types/overlay/frame/PixelWindow';
import type { OverlayView } from '../../../@types/overlay/OverlayView';
import { viewBasis } from '../../sky/viewBasis';
import { devicePx } from './devicePx';

/**
 * The view `window` of `view`'s frame covers, for what picks chunks and levels (`visibleChunks`, `planDraws`): centred
 * on the window centre's sky point (lib/projection.wesl's skyToClip inverted, Hammer's inverse since its AIT is
 * Hammer / √2), the frame's rotation, the window's size and its share of the AIT plane's width as fov. Off-centre
 * the AIT is not the frame's, so it is a cover, not a projection. The whole window gives `view` itself.
 */
export function windowView(view: OverlayView, window: PixelWindow): OverlayView {
    const [width, height] = devicePx(view);
    const { origin, size } = window;
    if (origin[0] === 0 && origin[1] === 0 && size[0] === width && size[1] === height) return view;
    const quarter = 0.25 * view.fovDeg * DEG;
    const ref = Math.SQRT2 * ((2 * Math.sin(quarter)) / Math.sqrt(1 + Math.cos(quarter)));
    // The window centre in the frame's clip, then Hammer's plane (east left; y in half-heights of the CSS aspect).
    const hx = -((2 * (origin[0] + size[0] / 2)) / width - 1) * ref;
    const hy = (1 - (2 * (origin[1] + size[1] / 2)) / height) * ref * (view.size[1] / view.size[0]);
    const z = Math.sqrt(1 - (hx / 4) ** 2 - (hy / 2) ** 2);
    const lam = 2 * Math.atan2(z * hx, 2 * (2 * z * z - 1));
    const phi = Math.asin(z * hy);
    const unit = [Math.cos(phi) * Math.cos(lam), Math.cos(phi) * Math.sin(lam), Math.sin(phi)];
    // m takes the sky to view space and is orthonormal, so its transpose takes view space back: sky component j is
    // m's column j (column-major: m[3j] … m[3j + 2]) dotted with the view-space unit vector.
    const m = viewBasis(view.centre, view.rotationDeg);
    const [x, y, sz] = [0, 3, 6].map(
        (c) => m[c] * unit[0] + m[c + 1] * unit[1] + m[c + 2] * unit[2],
    );
    const fovDeg = (8 * Math.asin((size[0] / width) * Math.sin((view.fovDeg * DEG) / 8))) / DEG;
    return {
        centre: [Math.atan2(y, x) / DEG, Math.asin(sz) / DEG],
        rotationDeg: view.rotationDeg,
        fovDeg,
        size: [size[0] / view.dpr, size[1] / view.dpr],
        dpr: view.dpr,
    };
}
