import { expect, test } from 'vitest';
import { finiteBlockMean } from '../../src/utils/levels/finiteBlockMean';

test('NaN and ±Infinity are no data: only the finite values are averaged', () => {
    const data = new Float32Array([2, Infinity, -Infinity, NaN, 4, 6, 0, 0, 0]);
    expect(finiteBlockMean(data, 3, 0, 0, 2)).toBe(3);
    expect(
        finiteBlockMean(new Float32Array([Infinity, NaN, -Infinity, NaN]), 2, 0, 0, 2),
    ).toBeNaN();
});
