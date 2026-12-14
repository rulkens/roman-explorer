import type { LevelChunk } from '../../@types/levels/LevelChunk';
import { CHUNK_HEADER_BYTES, MASK_CHUNK_MAGIC } from './codec.constants';
import { allocChunk } from './allocChunk';

/** The RXM1 bytes of a chunk's mask, ungzipped: the chunk header, then one u8 per pixel. */
export function encodeMaskChunk(chunk: LevelChunk): Uint8Array {
    const bytes = allocChunk(chunk, MASK_CHUNK_MAGIC, Uint8Array.BYTES_PER_ELEMENT);
    bytes.set(chunk.mask, CHUNK_HEADER_BYTES);
    return bytes;
}
