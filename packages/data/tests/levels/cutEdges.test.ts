import { expect, test } from 'vitest';
import { cutEdges } from '../../src/utils/levels/cutEdges';

test('cutEdges transposes the x strips', () => {
    const data = new Float32Array(256).map((_, i) => Math.floor(i / 16) * 100 + (i % 16));
    const out = cutEdges({ width: 16, height: 16, data }, 4, 2);
    expect([out.width, out.height]).toEqual([8, 8]);
    expect(Array.from(out.data.subarray(0, 2))).toEqual([50.5, 250.5]);
    expect(Array.from(out.data.subarray(6 * 8, 6 * 8 + 2))).toEqual([1250.5, 1252.5]);
});

test('cutEdges x-high row block holds the last columns', () => {
    const data = new Float32Array(256).map((_, i) => i % 16);
    const out = cutEdges({ width: 16, height: 16, data }, 4, 2);
    expect(out.data[2 * 8]).toBe(12.5);
});
