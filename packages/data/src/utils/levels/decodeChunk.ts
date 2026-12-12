import type { ChunkKey } from '../../@types/levels/ChunkKey';
import type { LevelChunk } from '../../@types/levels/LevelChunk';
import { CHUNK_HEADER_BYTES, CHUNK_MAGIC } from './levels.constants';

/** Reads RXL1 bytes; throws on a wrong magic or a body that is not exactly width × height floats. */
export function decodeChunk(bytes: ArrayBuffer, key: ChunkKey): LevelChunk {
    if (bytes.byteLength < CHUNK_HEADER_BYTES)
        throw new Error(`chunk too short: ${bytes.byteLength} bytes`);
    const view = new DataView(bytes);
    const magic = String.fromCharCode(...new Uint8Array(bytes, 0, 4));
    if (magic !== CHUNK_MAGIC)
        throw new Error(`chunk magic is ${JSON.stringify(magic)}, expected ${CHUNK_MAGIC}`);
    const width = view.getUint32(4, true);
    const height = view.getUint32(8, true);
    const gutter = view.getUint32(12, true);
    if (bytes.byteLength !== CHUNK_HEADER_BYTES + width * height * 4) {
        throw new Error(
            `chunk is ${bytes.byteLength} bytes, ${width}x${height} floats need ${CHUNK_HEADER_BYTES + width * height * 4}`,
        );
    }
    const data = new Float32Array(width * height);
    for (let i = 0; i < data.length; i++)
        data[i] = view.getFloat32(CHUNK_HEADER_BYTES + i * 4, true);
    return { key, width, height, gutter, data };
}
