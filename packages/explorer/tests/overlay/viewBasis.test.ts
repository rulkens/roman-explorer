import { describe, expect, it } from 'vitest';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import type { Mat3 } from '@roman-explorer/shared/@types/math/Mat3';
import { toUnitVector } from '@roman-explorer/data/geometry/toUnitVector';
import { viewBasis } from '../../src/services/mosaicOverlay/utils/viewBasis';

const apply = (m: Mat3, v: Vec3): Vec3 => [
    m[0] * v[0] + m[3] * v[1] + m[6] * v[2],
    m[1] * v[0] + m[4] * v[1] + m[7] * v[2],
    m[2] * v[0] + m[5] * v[1] + m[8] * v[2],
];

describe('viewBasis', () => {
    it('maps the centre to +x and north to +z', () => {
        const centre = [141.18, 26.75] as const;
        const m = viewBasis([...centre], 0);
        const [x, y, z] = apply(m, toUnitVector(...centre));
        expect(x).toBeCloseTo(1, 12);
        expect(y).toBeCloseTo(0, 12);
        expect(z).toBeCloseTo(0, 12);
        const north = apply(m, [0, 0, 1]);
        expect(north[1]).toBeCloseTo(0, 12);
        expect(north[2]).toBeCloseTo(Math.cos((26.75 * Math.PI) / 180), 12);
    });

    // At centre [0, 0] the rows are r0 = +x, r1 = +y (east), r2 = +z (north). Spike: m1 = c*r1 + s*r2,
    // m2 = -s*r1 + c*r2; at 90 deg m1 = +z and m2 = -y, so north (+z) lands on +y and east (+y) on -z.
    it('a 90 degree roll turns north to +y', () => {
        const m = viewBasis([0, 0], 90);
        const [nx, ny, nz] = apply(m, [0, 0, 1]);
        expect([nx, ny, nz].map((v) => +v.toFixed(12))).toEqual([0, 1, 0]);
        const [ex, ey, ez] = apply(m, [0, 1, 0]);
        expect([ex, ey, ez].map((v) => +v.toFixed(12))).toEqual([0, 0, -1]);
    });
});
