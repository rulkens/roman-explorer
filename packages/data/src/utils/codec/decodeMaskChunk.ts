import type { F16Chunk } from '../../@types/levels/F16Chunk';
import { CHUNK_HEADER_BYTES, MASK_CHUNK_MAGIC } from './codec.constants';
import { readChunkHeader } from './readChunkHeader';

/**
 * RXM1 bytes (encodeMaskChunk) → the chunk's mask, MASK_SATURATED | MASK_FILLED per pixel, gutter
 * included. `mask` views `bytes` without a copy.
 */
export function decodeMaskChunk(bytes: ArrayBuffer): Pick<F16Chunk, 'width' | 'height' | 'mask'> {
    const { width, height } = readChunkHeader(
        bytes,
        MASK_CHUNK_MAGIC,
        Uint8Array.BYTES_PER_ELEMENT,
    );
    return { width, height, mask: new Uint8Array(bytes, CHUNK_HEADER_BYTES, width * height) };
}
