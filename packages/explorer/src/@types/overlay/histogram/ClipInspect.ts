import type { ClipSide } from './ClipSide';

/**
 * Which clip overlays draw: blue over crushed blacks, red over blown whites.
 */
export type ClipInspect = Readonly<Record<ClipSide, boolean>>;
