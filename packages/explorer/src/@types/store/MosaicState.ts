import type { MosaicProgress } from '../mosaic/MosaicProgress';

/**
 * The colour mosaic's build status and progress, as the area panel shows it.
 * 'capped': too many skycells for a mosaic; 'ready': every tile is done, failed ones included.
 * Capped or cleared resets the counts to 0.
 */
export type MosaicState = MosaicProgress & { status: 'idle' | 'capped' | 'loading' | 'ready' };
