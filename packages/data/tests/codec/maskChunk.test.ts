import { expect, test } from 'vitest';
import { encodeMaskChunk } from '../../src/utils/codec/encodeMaskChunk';
import { readChunkHeader } from '../../src/utils/codec/readChunkHeader';
import { CHUNK_HEADER_BYTES } from '../../src/utils/codec/codec.constants';

test('a mask chunk is an RXM1 header with its chunk geometry, then one byte per pixel', () => {
    const mask = new Uint8Array([0, 1, 2, 3, 1, 0]);
    const key = { fileSetName: 's', level: 0, cx: 0, cy: 0 };
    const chunk = { key, width: 3, height: 2, gutter: 1, data: new Float32Array(6), mask };

    const bytes = encodeMaskChunk(chunk);

    expect(readChunkHeader(bytes.buffer as ArrayBuffer, 'RXM1', 1)).toEqual({
        width: 3,
        height: 2,
        gutter: 1,
    });
    expect(Array.from(bytes.subarray(CHUNK_HEADER_BYTES))).toEqual([0, 1, 2, 3, 1, 0]);
});
