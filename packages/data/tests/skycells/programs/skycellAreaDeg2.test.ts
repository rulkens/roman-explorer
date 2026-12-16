import { expect, test } from 'vitest';
import { skycellAreaDeg2 } from '../../../src/utils/skycells/programs/skycellAreaDeg2';

test('skycellAreaDeg2 of a 1° square on the equator is about 1 deg²', () => {
    // On the sphere: (π/180) · 2 sin(0.5°) sr = 0.99999 deg².
    const area = skycellAreaDeg2([
        [-0.5, -0.5],
        [0.5, -0.5],
        [0.5, 0.5],
        [-0.5, 0.5],
    ]);
    expect(area).toBeCloseTo(1, 3);
});

test('skycellAreaDeg2 shrinks a square of RA span with cos(dec)', () => {
    // 1° of RA by 1° of Dec at Dec 60: half the equatorial area.
    const area = skycellAreaDeg2([
        [10, 59.5],
        [11, 59.5],
        [11, 60.5],
        [10, 60.5],
    ]);
    expect(area).toBeCloseTo(0.5, 2);
});
