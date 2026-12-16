import type { OverlayView } from '../OverlayView';
import type { PixelWindow } from './PixelWindow';

/**
 * One view a frame draws, and the `window` of it that lands on its targets (device px of `view`'s frame).
 * The renderer sizes the view's targets by `window.size` and packs `view` with `window`.
 */
export type FrameView = { view: OverlayView; window: PixelWindow };
