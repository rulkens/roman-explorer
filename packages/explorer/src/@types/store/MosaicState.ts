import type { MosaicProgress } from '../mosaic/MosaicProgress';

export type MosaicState = MosaicProgress & { status: 'idle' | 'capped' | 'loading' | 'ready' };
