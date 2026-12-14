import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { MosaicDisplay } from '../../../@types/mosaic/display/MosaicDisplay';
import type { PixelWindow } from '../../../@types/overlay/frame/PixelWindow';
import type { OverlayView } from '../../../@types/overlay/OverlayView';
import { devicePx } from './devicePx';
import { windowMargin } from './windowMargin';

/**
 * The window to render so that cropping `tile` out of it equals the whole frame's render: `tile` grown by windowMargin
 * per side, clamped to the frame. Past the frame's edge the whole render's passes read 0, so a window that stops there
 * reads what it reads, and it never outgrows the frame.
 */
export function renderWindow(
    tile: PixelWindow,
    view: OverlayView,
    display: MosaicDisplay,
): PixelWindow {
    const margin = windowMargin(view, display);
    const frame = devicePx(view);
    const origin = tile.origin.map((o) => Math.max(0, o - margin)) as Vec2;
    const size = tile.size.map(
        (s, i) => Math.min(frame[i], tile.origin[i] + s + margin) - origin[i],
    ) as Vec2;
    return { origin, size };
}
