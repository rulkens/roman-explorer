import type { BlurFrame } from './BlurFrame';
import type { OverlayView } from '../OverlayView';

/**
 * Local contrast's frame: the base view it draws, and the row its blur and the output pass read. Only local
 * contrast has a view of its own; the chroma blurs read the screen's display target through a `ChromaFrame`.
 */
export type ContrastFrame = BlurFrame & { view: OverlayView };
