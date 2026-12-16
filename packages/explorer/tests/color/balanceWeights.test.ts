import { describe, expect, it } from 'vitest';
import { balanceWeights } from '../../src/utils/color/balanceWeights';
import { linearise } from '../../src/utils/color/linearise';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';

describe('linearise', () => {
    it('maps sRGB 0.5 to 0.21404', () => {
        expect(linearise([0.5, 0.5, 0.5])[0]).toBeCloseTo(0.21404, 5);
    });
});

describe('balanceWeights', () => {
    it('leaves blue, green and red unit vectors unchanged', () => {
        const primaries: Vec3[] = [
            [0, 0, 1],
            [0, 1, 0],
            [1, 0, 0],
        ];
        expect(balanceWeights(primaries)).toEqual(primaries);
    });
    it('sums each lit component to 1 over five spread colours', () => {
        const colours: Vec3[] = [
            [0.1, 0.2, 0.9],
            [0.3, 0.8, 0.7],
            [0.5, 0.9, 0.3],
            [0.8, 0.4, 0.1],
            [0.9, 0.1, 0.05],
        ];
        const w = balanceWeights(colours);
        for (let k = 0; k < 3; k++) {
            expect(w.reduce((s, v) => s + v[k], 0)).toBeCloseTo(1, 9);
        }
    });
    it('a blue + red pair synthesises green as their mean', () => {
        expect(
            balanceWeights([
                [0, 0, 1],
                [1, 0, 0],
            ]),
        ).toEqual([
            [0, 0.5, 1],
            [1, 0.5, 0],
        ]);
    });
    it('one fed channel draws grey', () => {
        expect(balanceWeights([[1, 0, 0]])).toEqual([[1, 1, 1]]);
    });
});
