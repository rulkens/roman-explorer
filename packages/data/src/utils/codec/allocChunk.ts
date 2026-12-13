import type { GutteredImage } from '../../@types/levels/GutteredImage';
import {
    CHUNK_GUTTER_OFFSET,
    CHUNK_HEADER_BYTES,
    CHUNK_HEIGHT_OFFSET,
    CHUNK_WIDTH_OFFSET,
} from './codec.constants';

/** Allocates a whole chunk: header filled in and the body zeroed, `valueBytes` per value. */
export function allocChunk(
    { width, height, gutter }: GutteredImage,
    magic: string,
    valueBytes: number,
): Uint8Array {
    const bytes = new Uint8Array(CHUNK_HEADER_BYTES + width * height * valueBytes);
    const view = new DataView(bytes.buffer);
    for (let i = 0; i < magic.length; i++) bytes[i] = magic.charCodeAt(i);
    view.setUint32(CHUNK_WIDTH_OFFSET, width, true);
    view.setUint32(CHUNK_HEIGHT_OFFSET, height, true);
    view.setUint32(CHUNK_GUTTER_OFFSET, gutter, true);
    return bytes;
}
