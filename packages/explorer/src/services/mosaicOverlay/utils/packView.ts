import { DEG } from '@roman-explorer/data/skycells.constants';
import type { Mat3 } from '@roman-explorer/shared/@types/math/Mat3';
import type { OverlayView } from '../../../@types/overlay/OverlayView';
import type { PixelWindow } from '../../../@types/overlay/frame/PixelWindow';
import { devicePx } from '../../../utils/display/frame/devicePx';

/**
 * The view uniform (layout: shaders/lib/projection.wesl): m's three columns padded to 16 B, (fov rad, 0, width,
 * height) in CSS px, then the clip scale and offset that put `window` of the W × H device px frame on the target:
 * the window's centre (cx, cy) in the frame's clip goes to the origin, its extent to ±1.
 */
export function packView(
    m: Mat3,
    view: OverlayView,
    { origin, size }: PixelWindow,
): Float32Array<ArrayBuffer> {
    const [width, height] = devicePx(view);
    const [sx, sy] = [width / size[0], height / size[1]];
    // −cx and −cy, written so the whole frame packs +0 rather than −0.
    const negCx = 1 - (2 * (origin[0] + size[0] / 2)) / width;
    const negCy = (2 * (origin[1] + size[1] / 2)) / height - 1;
    return new Float32Array([
        ...[0, 3, 6].flatMap((c) => [m[c], m[c + 1], m[c + 2], 0]),
        view.fovDeg * DEG,
        0,
        view.size[0],
        view.size[1],
        sx,
        sy,
        negCx * sx,
        negCy * sy,
    ]);
}
