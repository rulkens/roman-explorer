import type { F16Chunk } from '../../@types/levels/F16Chunk';
import { CHUNK_HEADER_BYTES, F16_CHUNK_MAGIC } from './codec.constants';
import { readChunkHeader } from './readChunkHeader';

/**
 * Reads RXH1 bytes. `bits` views `bytes` without a copy or a float conversion: the GPU takes the f16
 * bit patterns as they are, and the 16-byte header keeps the view 2-byte aligned.
 */
export function decodeF16Chunk(bytes: ArrayBuffer): Omit<F16Chunk, 'key' | 'mask'> {
    const header = readChunkHeader(bytes, F16_CHUNK_MAGIC, Uint16Array.BYTES_PER_ELEMENT);
    const bits = new Uint16Array(bytes, CHUNK_HEADER_BYTES, header.width * header.height);
    return { ...header, bits };
}
