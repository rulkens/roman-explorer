import type { ChunkKey } from './ChunkKey';
import type { GutteredImage } from './GutteredImage';

/**
 * One square tile of float pixels (MJy/sr) from a level of a coadd's pyramid.
 * Its gutter overlaps the neighbouring chunks, so sampling across a chunk edge is seamless.
 * Gutter pixels past the core edge are NaN, with mask 0.
 * `mask` is the level's hole-pass bits (`MaskedImage`), laid out like `data`.
 */
export type LevelChunk = GutteredImage & { key: ChunkKey; mask: Uint8Array };
