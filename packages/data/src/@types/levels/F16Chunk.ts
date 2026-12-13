import type { ChunkKey } from './ChunkKey';

/**
 * A level chunk as the client holds it: f16 bit patterns of MJy/sr values, row-major.
 * `width` and `height` include the gutter.
 */
export type F16Chunk = {
    key: ChunkKey;
    width: number;
    height: number;
    gutter: number;
    bits: Uint16Array;
};
