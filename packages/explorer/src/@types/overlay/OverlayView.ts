import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

/**
 * The view the WebGPU overlay projects the sky into: where it looks, how wide, at what size.
 * `centre` is [ra, dec] degrees; `fovDeg` spans the width.
 * `rotationDeg` is Aladin's view roll, in degrees.
 * `size` is in CSS px; `dpr` is device pixels per CSS px.
 */
export type OverlayView = {
    centre: Vec2;
    fovDeg: number;
    rotationDeg: number;
    size: Vec2;
    dpr: number;
};
