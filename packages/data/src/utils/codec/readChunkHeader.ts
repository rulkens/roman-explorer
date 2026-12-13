import type { GutteredImage } from '../../@types/levels/GutteredImage';
import {
    CHUNK_GUTTER_OFFSET,
    CHUNK_HEADER_BYTES,
    CHUNK_HEIGHT_OFFSET,
    CHUNK_WIDTH_OFFSET,
} from './codec.constants';

/** Throws on a wrong magic or a body that is not exactly width × height values of `valueBytes`. */
export function readChunkHeader(
    bytes: ArrayBuffer,
    magic: string,
    valueBytes: number,
): Omit<GutteredImage, 'data'> {
    if (bytes.byteLength < CHUNK_HEADER_BYTES)
        throw new Error(`chunk too short: ${bytes.byteLength} bytes`);
    const view = new DataView(bytes);
    const found = String.fromCharCode(...new Uint8Array(bytes, 0, magic.length));
    if (found !== magic)
        throw new Error(`chunk magic is ${JSON.stringify(found)}, expected ${magic}`);
    const width = view.getUint32(CHUNK_WIDTH_OFFSET, true);
    const height = view.getUint32(CHUNK_HEIGHT_OFFSET, true);
    const gutter = view.getUint32(CHUNK_GUTTER_OFFSET, true);
    const expected = CHUNK_HEADER_BYTES + width * height * valueBytes;
    if (bytes.byteLength !== expected)
        throw new Error(
            `chunk is ${bytes.byteLength} bytes, ${width}x${height} ${magic} needs ${expected}`,
        );
    return { width, height, gutter };
}
