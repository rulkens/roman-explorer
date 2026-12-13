import { expect, test } from 'vitest';
import { decodeLz4Chunks } from '../../src/utils/asdf/decodeLz4Chunks';

function floatBytes(values: number[]): number[] {
    return [...new Uint8Array(new Float32Array(values).buffer)];
}

/** One framed chunk: u32 BE length (counts the raw-size field), u32 LE raw size, lz4 block. */
function chunk(rawSize: number, block: number[]): number[] {
    const head = new Uint8Array(8);
    const view = new DataView(head.buffer);
    view.setUint32(0, block.length + 4);
    view.setUint32(4, rawSize, true);
    return [...head, ...block];
}

// Chunk 1: literals only. Chunk 2: 4 literal bytes, then a match of offset 4 and length 12.
const chunk1 = chunk(12, [0xc0, ...floatBytes([1.5, NaN, -2])]);
const chunk2 = chunk(16, [0x48, ...floatBytes([0.25]), 0x04, 0x00]);
const data = new Uint8Array([...chunk1, ...chunk2]);

test('decodeLz4Chunks decodes a two-chunk fixture to known floats', () => {
    const out = new Float32Array(decodeLz4Chunks(data, 28).buffer);
    expect(out.length).toBe(7);
    expect(out[0]).toBe(1.5);
    expect(Number.isNaN(out[1])).toBe(true);
    expect(out[2]).toBe(-2);
    expect([...out.slice(3)]).toEqual([0.25, 0.25, 0.25, 0.25]);
});

test('decodeLz4Chunks throws when the decoded size differs from rawSize', () => {
    expect(() => decodeLz4Chunks(data, 32)).toThrow(/28/);
});
