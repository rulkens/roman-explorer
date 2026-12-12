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
        const w = balanceWeights({ F1: [0, 0, 1], F2: [0, 1, 0], F3: [1, 0, 0] });
        expect(w).toEqual({ F1: [0, 0, 1], F2: [0, 1, 0], F3: [1, 0, 0] });
    });
    it('sums each lit component to 1 over five spread colours', () => {
        const colours: Record<string, Vec3> = {
            a: [0.1, 0.2, 0.9],
            b: [0.3, 0.8, 0.7],
            c: [0.5, 0.9, 0.3],
            d: [0.8, 0.4, 0.1],
            e: [0.9, 0.1, 0.05],
        };
        const w = balanceWeights(colours);
        for (let k = 0; k < 3; k++) {
            expect(Object.values(w).reduce((s, v) => s + v[k], 0)).toBeCloseTo(1, 9);
        }
    });
    it('keeps an unlit component at 0 without NaN (blue + red only)', () => {
        const w = balanceWeights({ F1: [0, 0, 1], F2: [1, 0, 0] });
        expect(w.F1).toEqual([0, 0, 1]);
        expect(w.F2).toEqual([1, 0, 0]);
    });
});
