import type { BlurFrame } from './BlurFrame';
import type { PixelWindow } from './PixelWindow';
import type { OverlayView } from '../OverlayView';

/**
 * Local contrast's frame: the base view it draws, the `window` of that base the screen window needs, and the row its
 * blur and the output pass read. Only local contrast has a view of its own; the chroma blurs read the screen's
 * display target through a `ChromaFrame`.
 */
export type ContrastFrame = BlurFrame & { view: OverlayView; window: PixelWindow };
