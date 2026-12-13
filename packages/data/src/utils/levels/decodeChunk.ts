import type { ChunkKey } from '../../@types/levels/ChunkKey';
import type { LevelChunk } from '../../@types/levels/LevelChunk';
import {
    CHUNK_GUTTER_OFFSET,
    CHUNK_HEADER_BYTES,
    CHUNK_HEIGHT_OFFSET,
    CHUNK_MAGIC,
    CHUNK_WIDTH_OFFSET,
} from './levels.constants';

/** Reads RXL1 bytes; throws on a wrong magic or a body that is not exactly width × height floats. */
export function decodeChunk(bytes: ArrayBuffer, key: ChunkKey): LevelChunk {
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
    const data = new Float32Array(width * height);
    for (let i = 0; i < data.length; i++)
        data[i] = view.getFloat32(CHUNK_HEADER_BYTES + i * Float32Array.BYTES_PER_ELEMENT, true);
    return { key, width, height, gutter, data };
}
