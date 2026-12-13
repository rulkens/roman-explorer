import type { GutteredImage } from '../../@types/levels/GutteredImage';
import { CHUNK_HEADER_BYTES } from './codec.constants';

/** Allocates a whole chunk: header filled in and the body zeroed, `valueBytes` per value. */
export function allocChunk(
    { width, height, gutter }: GutteredImage,
    magic: string,
    valueBytes: number,
): Uint8Array {
    const bytes = new Uint8Array(CHUNK_HEADER_BYTES + width * height * valueBytes);
    const view = new DataView(bytes.buffer);
    for (let i = 0; i < 4; i++) bytes[i] = magic.charCodeAt(i);
    view.setUint32(4, width, true);
    view.setUint32(8, height, true);
    view.setUint32(12, gutter, true);
    return bytes;
}
