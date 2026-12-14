import { expect, test } from 'vitest';
import { mollweide } from '../../src/utils/sky/mollweide';

test('mollweide puts RA 0, Dec 0 at the centre', () => {
    const [x, y] = mollweide(0, 0);
    expect(x).toBeCloseTo(0, 12);
    expect(y).toBeCloseTo(0, 12);
});

test('mollweide puts RA 90 on the left half and RA 270 on the right', () => {
    // On the equator x = (2√2/π)·λ, and RA 90 is λ = −π/2: x = −√2.
    expect(mollweide(90, 0)[0]).toBeCloseTo(-Math.SQRT2, 9);
    expect(mollweide(270, 0)[0]).toBeCloseTo(Math.SQRT2, 9);
});

test('mollweide puts the north pole at the top', () => {
    const [x, y] = mollweide(123, 90);
    expect(x).toBeCloseTo(0, 9);
    expect(y).toBeCloseTo(Math.SQRT2, 9);
});

test('mollweide solves the auxiliary angle at Dec 45', () => {
    // y = √2 sin θ, and θ must satisfy 2θ + sin 2θ = π sin 45°.
    const [, y] = mollweide(0, 45);
    const theta = Math.asin(y / Math.SQRT2);
    expect(2 * theta + Math.sin(2 * theta)).toBeCloseTo(Math.PI * Math.sin(Math.PI / 4), 9);
});
