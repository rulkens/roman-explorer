import { expect, test } from 'vitest';
import { binLevel } from '../../src/utils/levels/binLevel';

const N = NaN;

test('binLevel averages finite values and keeps NaN only for an all-NaN block', () => {
    const data = new Float32Array([1, 3, N, N, 5, 7, N, N, 2, N, 8, 8, N, N, 8, N]);
    const out = binLevel({ width: 4, height: 4, data });
    expect([out.width, out.height]).toEqual([2, 2]);
    expect(Array.from(out.data)).toEqual([4, N, 2, 8]);
});

test('binLevel carries saturation down: a block with one +Infinity is +Infinity', () => {
    const data = new Float32Array([1, Infinity, N, N, 5, 7, N, N]);
    const out = binLevel({ width: 4, height: 2, data });
    expect(Array.from(out.data)).toEqual([Infinity, N]);
});

test('binLevel throws on an odd side', () => {
    expect(() => binLevel({ width: 3, height: 4, data: new Float32Array(12) })).toThrow();
});
