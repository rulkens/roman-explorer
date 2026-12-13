import type { GutteredImage } from '../../@types/levels/GutteredImage';
import {
    CHUNK_GUTTER_OFFSET,
    CHUNK_HEADER_BYTES,
    CHUNK_HEIGHT_OFFSET,
    CHUNK_MAGIC,
    CHUNK_WIDTH_OFFSET,
} from './levels.constants';

/**
 * Reads RXL1 bytes (a chunk or the edges file); throws on a wrong magic or a body that is not exactly
 * width × height floats. `data` views `bytes` without a copy: the 16-byte header keeps it 4-byte
 * aligned, and the view reads host order, little-endian on every browser and Node host we run.
 */
export function decodeChunk(bytes: ArrayBuffer): GutteredImage {
    if (bytes.byteLength < CHUNK_HEADER_BYTES)
        throw new Error(`chunk too short: ${bytes.byteLength} bytes`);
    const view = new DataView(bytes);
    const magic = String.fromCharCode(...new Uint8Array(bytes, 0, CHUNK_MAGIC.length));
    if (magic !== CHUNK_MAGIC)
        throw new Error(`chunk magic is ${JSON.stringify(magic)}, expected ${CHUNK_MAGIC}`);
    const width = view.getUint32(CHUNK_WIDTH_OFFSET, true);
    const height = view.getUint32(CHUNK_HEIGHT_OFFSET, true);
    const gutter = view.getUint32(CHUNK_GUTTER_OFFSET, true);
    const expected = CHUNK_HEADER_BYTES + width * height * Float32Array.BYTES_PER_ELEMENT;
    if (bytes.byteLength !== expected) {
        throw new Error(
            `chunk is ${bytes.byteLength} bytes, ${width}x${height} floats need ${expected}`,
        );
    }
    const data = new Float32Array(bytes, CHUNK_HEADER_BYTES, width * height);
    return { width, height, gutter, data };
}
