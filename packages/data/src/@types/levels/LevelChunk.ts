import type { ChunkKey } from './ChunkKey';
import type { GutteredImage } from './GutteredImage';

/** Gutter pixels past the core edge are NaN. */
export type LevelChunk = GutteredImage & { key: ChunkKey };
