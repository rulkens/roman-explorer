import type { GutteredImage } from '../../@types/levels/GutteredImage';
import { CHUNK_HEADER_BYTES, F32_CHUNK_MAGIC } from './codec.constants';
import { readChunkHeader } from './readChunkHeader';

/**
 * Reads RXL1 bytes (the edges file). `data` views `bytes` without a copy: the 16-byte header keeps it
 * 4-byte aligned, and the view reads host order, little-endian on every browser and Node host we run.
 */
export function decodeF32Chunk(bytes: ArrayBuffer): GutteredImage {
    const header = readChunkHeader(bytes, F32_CHUNK_MAGIC, Float32Array.BYTES_PER_ELEMENT);
    const data = new Float32Array(bytes, CHUNK_HEADER_BYTES, header.width * header.height);
    return { ...header, data };
}
