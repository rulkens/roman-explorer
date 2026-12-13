import { expect, test } from 'vitest';
import { decodeChunk } from '../../src/utils/levels/decodeChunk';
import { encodeChunk } from '../../src/utils/levels/encodeChunk';

const key = { fileSetName: 'x', level: 0, cx: 0, cy: 0 };

test('decodeChunk(encodeChunk(x)) round-trips NaN and -0', () => {
    const data = new Float32Array([
        NaN,
        -0,
        1e-30,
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
    const bytes = encodeChunk({ width: 5, height: 8, data, gutter: 1 });
    const out = decodeChunk(bytes.buffer as ArrayBuffer, key);
    expect([out.width, out.height, out.gutter]).toEqual([5, 8, 1]);
    expect(out.key).toBe(key);
    data.forEach((v, i) => expect(Object.is(out.data[i], v)).toBe(true));
});

test('the header is little-endian RXL1', () => {
    const bytes = encodeChunk({ width: 3, height: 2, data: new Float32Array(6), gutter: 1 });
    expect(String.fromCharCode(...bytes.subarray(0, 4))).toBe('RXL1');
    expect(Array.from(bytes.subarray(4, 8))).toEqual([3, 0, 0, 0]);
    expect(bytes.length).toBe(16 + 6 * 4);
});

test('decodeChunk throws on a short body and on a wrong magic', () => {
    const bytes = encodeChunk({ width: 3, height: 2, data: new Float32Array(6), gutter: 0 });
    expect(() =>
        decodeChunk(bytes.slice(0, bytes.length - 4).buffer as ArrayBuffer, key),
    ).toThrow();
    const bad = bytes.slice();
    bad[0] = 0x58;
    expect(() => decodeChunk(bad.buffer as ArrayBuffer, key)).toThrow();
});
