import type { GutteredImage } from '../../@types/levels/GutteredImage';
import {
    CHUNK_GUTTER_OFFSET,
    CHUNK_HEADER_BYTES,
    CHUNK_HEIGHT_OFFSET,
    CHUNK_MAGIC,
    CHUNK_WIDTH_OFFSET,
} from './levels.constants';

/** The RXL1 bytes of a chunk (also the edges file, gutter 0): little-endian on every host. */
export function encodeChunk(chunk: GutteredImage): Uint8Array {
    const bytes = new Uint8Array(
        CHUNK_HEADER_BYTES + chunk.data.length * Float32Array.BYTES_PER_ELEMENT,
    );
    const view = new DataView(bytes.buffer);
    for (let i = 0; i < CHUNK_MAGIC.length; i++) bytes[i] = CHUNK_MAGIC.charCodeAt(i);
    view.setUint32(CHUNK_WIDTH_OFFSET, chunk.width, true);
    view.setUint32(CHUNK_HEIGHT_OFFSET, chunk.height, true);
    view.setUint32(CHUNK_GUTTER_OFFSET, chunk.gutter, true);
    chunk.data.forEach((v, i) =>
        view.setFloat32(CHUNK_HEADER_BYTES + i * Float32Array.BYTES_PER_ELEMENT, v, true),
    );
    return bytes;
}
