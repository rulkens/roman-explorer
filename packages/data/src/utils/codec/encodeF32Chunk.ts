import type { GutteredImage } from '../../@types/levels/GutteredImage';
import { CHUNK_HEADER_BYTES, F32_CHUNK_MAGIC } from './codec.constants';
import { writeChunkHeader } from './writeChunkHeader';

/** The RXL1 bytes of an image (the edges file, gutter 0): little-endian on every host. */
export function encodeF32Chunk(chunk: GutteredImage): Uint8Array {
    const bytes = writeChunkHeader(chunk, F32_CHUNK_MAGIC, Float32Array.BYTES_PER_ELEMENT);
    const view = new DataView(bytes.buffer);
    chunk.data.forEach((v, i) => view.setFloat32(CHUNK_HEADER_BYTES + i * 4, v, true));
    return bytes;
}
