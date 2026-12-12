import type { PixelRect } from '../../../@types/sky/PixelRect';

/** True when a dragged box is too small to mean an area: a click that wobbled. */
export function isClickSized({ w, h }: PixelRect, minPx: number): boolean {
    return w < minPx && h < minPx;
}
