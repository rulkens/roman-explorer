import { expect, test } from 'vitest';
import { finiteBlockMean } from '../../src/utils/levels/finiteBlockMean';

test('NaN and -Infinity are no data: only the finite values are averaged', () => {
    const data = new Float32Array([2, NaN, -Infinity, NaN, 4, 6, 0, 0, 0]);
    expect(finiteBlockMean(data, 3, 0, 0, 2)).toBe(3);
    expect(finiteBlockMean(new Float32Array([NaN, NaN, -Infinity, NaN]), 2, 0, 0, 2)).toBeNaN();
});

test('one saturated (+Infinity) value saturates its block, whatever else is in it', () => {
    expect(finiteBlockMean(new Float32Array([1, Infinity, 3, NaN]), 2, 0, 0, 2)).toBe(Infinity);
    expect(finiteBlockMean(new Float32Array([NaN, NaN, NaN, Infinity]), 2, 0, 0, 2)).toBe(Infinity);
});
