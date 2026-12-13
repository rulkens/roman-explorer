import { expect, test } from 'vitest';
import { cropCore } from '../../src/utils/source/cropCore';

test('cropCore keeps the centre', () => {
    const data = new Float32Array(36).map((_, i) => Math.floor(i / 6) * 10 + (i % 6));
    const out = cropCore({ width: 6, height: 6, data }, 1);
    expect([out.width, out.height]).toEqual([4, 4]);
    expect(Array.from(out.data.subarray(0, 4))).toEqual([11, 12, 13, 14]);
    expect(out.data[15]).toBe(44);
});
