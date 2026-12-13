import { LZ4_CHUNK_LENGTH_BYTES, LZ4_CHUNK_RAW_SIZE_BYTES } from './asdf.constants';
import { decodeLz4Block } from './decodeLz4Block';

/** Decodes an ASDF lz4 block's used bytes (after the header): a run of framed chunks, `rawSize` bytes out. */
export function decodeLz4Chunks(data: Uint8Array, rawSize: number): Uint8Array {
    const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
    const out = new Uint8Array(rawSize);
    let pos = 0;
    let written = 0;
    while (pos < data.length) {
        const length = view.getUint32(pos);
        pos += LZ4_CHUNK_LENGTH_BYTES;
        const block = data.subarray(pos + LZ4_CHUNK_RAW_SIZE_BYTES, pos + length);
        written = decodeLz4Block(block, out, written);
        pos += length;
    }
    if (written !== rawSize) throw new Error(`lz4 decoded ${written} bytes, expected ${rawSize}`);
    return out;
}
