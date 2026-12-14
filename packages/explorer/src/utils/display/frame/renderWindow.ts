import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { MosaicDisplay } from '../../../@types/mosaic/display/MosaicDisplay';
import type { PixelWindow } from '../../../@types/overlay/frame/PixelWindow';
import type { OverlayView } from '../../../@types/overlay/OverlayView';
import { chromaFrame } from './chromaFrame';
import { COVERAGE_FILL_ARCSEC } from './frame.constants';
import { fullWindow } from './fullWindow';
import { windowMargin } from './windowMargin';

/**
 * The window to render so that cropping `tile` out of it equals the whole frame's render: `tile` grown by windowMargin
 * per side, its origin snapped down to a common multiple of both chroma factors (chromaFrame throws off its coarse
 * grid), not clamped to the frame (it may pass the frame's edge).
 */
export function renderWindow(
    tile: PixelWindow,
    view: OverlayView,
    display: MosaicDisplay,
): PixelWindow {
    const margin = windowMargin(view, display);
    // The colour noise blur off is CHROMA_FRAME_OFF, factor 1, so the grid is then the fill's alone.
    const [fill, noise] = [COVERAGE_FILL_ARCSEC, display.chroma.radius].map(
        (radius) => chromaFrame(view, fullWindow(view), radius).factor,
    );
    let [a, b] = [fill, noise];
    while (b !== 0) [a, b] = [b, a % b];
    // Their least common multiple, a their greatest common divisor.
    const grid = (fill / a) * noise;
    const origin = tile.origin.map((o) => Math.floor((o - margin) / grid) * grid) as Vec2;
    const size = tile.size.map((s, i) => tile.origin[i] + s + margin - origin[i]) as Vec2;
    return { origin, size };
}
