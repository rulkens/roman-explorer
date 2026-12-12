import type { ChunkKey } from './ChunkKey';

/** `width`/`height` include the gutter ring; gutter pixels past the core edge are NaN. */
export type LevelChunk = { key: ChunkKey; width: number; height: number; gutter: number; data: Float32Array };
