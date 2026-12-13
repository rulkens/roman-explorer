import type { GutteredImage } from '../../@types/levels/GutteredImage';
import { CHUNK_HEADER_BYTES, F32_CHUNK_MAGIC } from './codec.constants';

/**
 * Reads RXL1 bytes (a chunk or the edges file); throws on a wrong magic or a body that is not exactly
 * width × height floats. `data` views `bytes` without a copy: the 16-byte header keeps it 4-byte
 * aligned, and the view reads host order, little-endian on every browser and Node host we run.
 */
export function decodeF32Chunk(bytes: ArrayBuffer): GutteredImage {
    if (bytes.byteLength < CHUNK_HEADER_BYTES)
        throw new Error(`chunk too short: ${bytes.byteLength} bytes`);
    const view = new DataView(bytes);
    const magic = String.fromCharCode(...new Uint8Array(bytes, 0, 4));
    if (magic !== F32_CHUNK_MAGIC)
        throw new Error(`chunk magic is ${JSON.stringify(magic)}, expected ${F32_CHUNK_MAGIC}`);
    const width = view.getUint32(4, true);
    const height = view.getUint32(8, true);
    const gutter = view.getUint32(12, true);
    if (bytes.byteLength !== CHUNK_HEADER_BYTES + width * height * 4) {
        throw new Error(
            `chunk is ${bytes.byteLength} bytes, ${width}x${height} floats need ${CHUNK_HEADER_BYTES + width * height * 4}`,
        );
    }
    const data = new Float32Array(bytes, CHUNK_HEADER_BYTES, width * height);
    return { width, height, gutter, data };
}
