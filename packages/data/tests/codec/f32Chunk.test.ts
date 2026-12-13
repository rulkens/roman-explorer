import { expect, test } from 'vitest';
import { decodeF32Chunk } from '../../src/utils/codec/decodeF32Chunk';
import { encodeF32Chunk } from '../../src/utils/codec/encodeF32Chunk';

test('decodeF32Chunk(encodeF32Chunk(x)) round-trips NaN, +Infinity and -0, viewing the bytes without a copy', () => {
    const data = new Float32Array([
        NaN,
        -0,
        Infinity,
        600,
        0,
        1,
        2,
        3,
        4,
        5,
        6,
        7,
        8,
        9,
        10,
        11,
        12,
        13,
        14,
        15,
        16,
        17,
        18,
        19,
        20,
        21,
        22,
        23,
        24,
        25,
        26,
        27,
        28,
        29,
        30,
        31,
        32,
        33,
        34,
        35,
    ]);
    const bytes = encodeF32Chunk({ width: 5, height: 8, data, gutter: 1 });
    const out = decodeF32Chunk(bytes.buffer as ArrayBuffer);
    expect([out.width, out.height, out.gutter]).toEqual([5, 8, 1]);
    expect(out.data.buffer).toBe(bytes.buffer);
    data.forEach((v, i) => expect(Object.is(out.data[i], v)).toBe(true));
});

test('the header is little-endian RXL1', () => {
    const bytes = encodeF32Chunk({ width: 3, height: 2, data: new Float32Array(6), gutter: 1 });
    expect(String.fromCharCode(...bytes.subarray(0, 4))).toBe('RXL1');
    expect(Array.from(bytes.subarray(4, 8))).toEqual([3, 0, 0, 0]);
    expect(bytes.length).toBe(16 + 6 * 4);
});

test('decodeF32Chunk throws on a short body and on a wrong magic', () => {
    const bytes = encodeF32Chunk({ width: 3, height: 2, data: new Float32Array(6), gutter: 0 });
    expect(() => decodeF32Chunk(bytes.slice(0, bytes.length - 4).buffer as ArrayBuffer)).toThrow();
    const bad = bytes.slice();
    bad[0] = 0x58;
    expect(() => decodeF32Chunk(bad.buffer as ArrayBuffer)).toThrow();
});
