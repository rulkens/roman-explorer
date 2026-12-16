import type { PixelWindow } from '../../../@types/overlay/frame/PixelWindow';
import type { OverlayView } from '../../../@types/overlay/OverlayView';
import { devicePx } from './devicePx';

/** The window of `view` that is its whole frame: what the live canvas holds. */
export function fullWindow(view: OverlayView): PixelWindow {
    return { origin: [0, 0], size: devicePx(view) };
}
