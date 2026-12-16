import { expect, test } from 'vitest';
import { toRaDec } from '../../src/utils/geometry/toRaDec';

test('toRaDec returns RA in [0, 360)', () => {
    const [ra, dec] = toRaDec([0, -1, 0]);
    expect(ra).toBeCloseTo(270, 9);
    expect(dec).toBeCloseTo(0, 9);
});

test('toRaDec reads the north pole', () => {
    expect(toRaDec([0, 0, 1])[1]).toBeCloseTo(90, 9);
});
