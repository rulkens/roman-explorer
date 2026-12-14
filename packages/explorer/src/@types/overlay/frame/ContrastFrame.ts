import type { BlurFrame } from './BlurFrame';
import type { OverlayView } from '../OverlayView';

/**
 * Local contrast's frame: the base view it draws, and the row its blur and the output pass read. Only local
 * contrast has a view of its own; other blurs read the screen's display target and are a bare `BlurFrame`.
 */
export type ContrastFrame = BlurFrame & { view: OverlayView };
