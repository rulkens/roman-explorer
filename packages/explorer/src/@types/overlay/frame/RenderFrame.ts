import type { MosaicDisplay } from '../../mosaic/display/MosaicDisplay';
import type { ClipInspect } from '../histogram/ClipInspect';
import type { OverlayView } from '../OverlayView';
import type { PixelWindow } from './PixelWindow';

/**
 * One render: the frame `view`, the `window` of it the target holds, and how to draw it.
 * `display` null draws nothing (coverage 0), as the live overlay does before its first `setDisplay`.
 * `inspect` is CLIP_INSPECT_OFF (utils/mosaic/histogram/histogram.constants.ts) unless the clip overlay is shown.
 */
export type RenderFrame = {
    view: OverlayView;
    window: PixelWindow;
    display: MosaicDisplay | null;
    opacity: number;
    inspect: ClipInspect;
};
