import type { GutteredImage } from '../../@types/levels/GutteredImage';
import { CHUNK_HEADER_BYTES, F16_CHUNK_MAGIC, F16_MAX } from './codec.constants';
import { writeChunkHeader } from './writeChunkHeader';

/**
 * The RXH1 bytes of a chunk, ungzipped. A finite value past ±F16_MAX is written ±Infinity: rounding
 * would leave 65504–65519 finite, and +Infinity is saturated white. NaN stays NaN (no data).
 * Float16Array writes host order, little-endian on every Node host we run.
 */
export function encodeF16Chunk(chunk: GutteredImage): Uint8Array {
    const bytes = writeChunkHeader(chunk, F16_CHUNK_MAGIC, Float16Array.BYTES_PER_ELEMENT);
    const values = new Float16Array(bytes.buffer, CHUNK_HEADER_BYTES, chunk.data.length);
    chunk.data.forEach((v, i) => {
        values[i] = v > F16_MAX ? Infinity : v < -F16_MAX ? -Infinity : v;
    });
    return bytes;
}
