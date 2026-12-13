import { expect, test } from 'vitest';
import { sortFloats } from '../../src/utils/noise/sortFloats';
import { seededGaussian } from './seededGaussian';

test('sortFloats orders signs, zeros, infinities and NaN of either sign like a typed sort', () => {
    const negativeNaN = new Float32Array(new Uint32Array([0xffc00000]).buffer)[0];
    const values = new Float32Array([
        ...seededGaussian(5000, 10),
        negativeNaN,
        NaN,
        -0,
        0,
        Infinity,
        -Infinity,
        -1e-40,
        1e-40,
    ]);
    const sorted = sortFloats(values);
    const expected = values.slice().sort();
    expect(sorted.length).toBe(values.length);
    sorted.forEach((v, i) => expect(Object.is(v, expected[i])).toBe(true));
    expect(values[5000]).toBeNaN(); // the input is untouched
});
