import { DEG } from '@roman-explorer/data/skycells.constants';
import type { Mat3 } from '@roman-explorer/shared/@types/math/Mat3';
import type { OverlayView } from '../../../@types/overlay/OverlayView';

/** The view uniform (layout: shaders/lib/projection.wesl): m's three columns padded to 16 B, then (fov rad, 0, width, height) in CSS px. */
export function packView(m: Mat3, { fovDeg, size }: OverlayView): Float32Array<ArrayBuffer> {
    return new Float32Array([
        ...[0, 3, 6].flatMap((c) => [m[c], m[c + 1], m[c + 2], 0]),
        fovDeg * DEG,
        0,
        size[0],
        size[1],
    ]);
}
