import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { OverlayView } from '../../../@types/overlay/OverlayView';

/**
 * A view's canvas size in device pixels. The frame renderer sizes its targets with it and `contrastFrame`'s uv map
 * reads it, so they cannot disagree on rounding.
 */
export function devicePx({ size, dpr }: Pick<OverlayView, 'size' | 'dpr'>): Vec2 {
    return [Math.round(size[0] * dpr), Math.round(size[1] * dpr)];
}
