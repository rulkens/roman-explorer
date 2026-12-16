import { describe, expect, it } from 'vitest';
import { solveOffsets } from '../../../src/utils/seams/solveOffsets';

describe('solveOffsets', () => {
    it('on a 3-tile chain', () => {
        const o = solveOffsets([
            { a: 'A', b: 'B', offset: 0.03, sigma: 0.01 },
            { a: 'B', b: 'C', offset: -0.01, sigma: 0.01 },
        ]);
        expect(o.A).toBeCloseTo(0.016667, 6);
        expect(o.B).toBeCloseTo(-0.013333, 6);
        expect(o.C).toBeCloseTo(-0.003333, 6);
    });
    it('keeps zero mean per group and leaves identical neighbours at 0', () => {
        const o = solveOffsets([
            { a: 'A', b: 'B', offset: 0.2, sigma: 0.01 },
            { a: 'C', b: 'D', offset: 0, sigma: 0.01 },
            { a: 'D', b: 'E', offset: 0, sigma: 0.01 },
        ]);
        expect(o.A + o.B).toBeCloseTo(0, 9);
        expect(o.A - o.B).toBeCloseTo(0.2, 9);
        expect([o.C, o.D, o.E]).toEqual([0, 0, 0]);
    });
    it('keeps a gain mismatch in bright pairs off a faint border (Orion, 2026-12-14)', () => {
        // Faint F1 | F2 agree (0 ± 0.002); three bright pairs round the loop F2 - T1 - T2 - F1 each read 1.2 ± 0.3, as
        // a 3-8% gain step does on 20-100 MJy/sr. The loop misses closure by 3.6: unweighted, each of the four pairs
        // took 0.9 of it, ~30% of the faint sky drawn as an edge. Weighted by 1/σ², the faint pair takes
        // 3.6 · 0.002² / (3 · 0.3² + 0.002²) = 5.33e-5 of it.
        const o = solveOffsets([
            { a: 'F1', b: 'F2', offset: 0, sigma: 0.002 },
            { a: 'F2', b: 'T1', offset: 1.2, sigma: 0.3 },
            { a: 'T1', b: 'T2', offset: 1.2, sigma: 0.3 },
            { a: 'T2', b: 'F1', offset: 1.2, sigma: 0.3 },
        ]);
        expect(o.F1 - o.F2).toBeCloseTo(-5.33e-5, 6);
        expect(o.F1 + o.F2 + o.T1 + o.T2).toBeCloseTo(0, 9);
    });
});
