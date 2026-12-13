import type { GutteredImage } from '../../@types/levels/GutteredImage';
import { CHUNK_HEADER_BYTES, F32_CHUNK_MAGIC } from './codec.constants';

/** The RXL1 bytes of a chunk (also the edges file, gutter 0): little-endian on every host. */
export function encodeF32Chunk(chunk: GutteredImage): Uint8Array {
    const bytes = new Uint8Array(CHUNK_HEADER_BYTES + chunk.data.length * 4);
    const view = new DataView(bytes.buffer);
    for (let i = 0; i < 4; i++) bytes[i] = F32_CHUNK_MAGIC.charCodeAt(i);
    view.setUint32(4, chunk.width, true);
    view.setUint32(8, chunk.height, true);
    view.setUint32(12, chunk.gutter, true);
    chunk.data.forEach((v, i) => view.setFloat32(CHUNK_HEADER_BYTES + i * 4, v, true));
    return bytes;
}
