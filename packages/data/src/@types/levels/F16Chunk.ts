import type { ChunkKey } from './ChunkKey';

/** A level chunk as the client holds it: f16 bit patterns (MJy/sr), row-major, `width`/`height` with the gutter. */
export type F16Chunk = {
    key: ChunkKey;
    width: number;
    height: number;
    gutter: number;
    bits: Uint16Array;
};
