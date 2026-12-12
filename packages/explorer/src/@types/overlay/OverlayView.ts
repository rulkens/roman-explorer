import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

/** `centre` is [ra, dec] degrees; `size` in CSS px; `fovDeg` spans the width. */
export type OverlayView = {
    centre: Vec2;
    fovDeg: number;
    rotationDeg: number;
    size: Vec2;
    dpr: number;
};
