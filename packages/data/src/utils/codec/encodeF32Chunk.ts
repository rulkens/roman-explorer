import type { GutteredImage } from '../../@types/levels/GutteredImage';
import { CHUNK_HEADER_BYTES, F32_CHUNK_MAGIC } from './codec.constants';
import { allocChunk } from './allocChunk';

/** The RXL1 bytes of an image (the edges file, gutter 0): little-endian on every host. */
export function encodeF32Chunk(chunk: GutteredImage): Uint8Array {
    const bytes = allocChunk(chunk, F32_CHUNK_MAGIC, Float32Array.BYTES_PER_ELEMENT);
    const view = new DataView(bytes.buffer);
    chunk.data.forEach((v, i) =>
        view.setFloat32(CHUNK_HEADER_BYTES + i * Float32Array.BYTES_PER_ELEMENT, v, true),
    );
    return bytes;
}
