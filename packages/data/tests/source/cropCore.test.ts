import { expect, test } from 'vitest';
import { cropCore } from '../../src/utils/source/cropCore';

test('cropCore crops the mask with the values', () => {
    const data = new Float32Array(36).map((_, i) => Math.floor(i / 6) * 10 + (i % 6));
    const mask = new Uint8Array(36).map((_, i) => i);
    const out = cropCore({ width: 6, height: 6, data, mask }, 1);
    expect([out.width, out.height]).toEqual([4, 4]);
    expect(Array.from(out.data.subarray(0, 4))).toEqual([11, 12, 13, 14]);
    expect(out.data[15]).toBe(44);
    expect(Array.from(out.mask.subarray(0, 4))).toEqual([7, 8, 9, 10]);
    expect(out.mask[15]).toBe(28);
});
