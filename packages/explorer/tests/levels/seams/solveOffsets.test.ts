import { describe, expect, it } from 'vitest';
import { solveOffsets } from '../../../src/utils/seams/solveOffsets';

describe('solveOffsets', () => {
    it('on a 3-tile chain', () => {
        const o = solveOffsets([
            { a: 'A', b: 'B', offset: 0.03 },
            { a: 'B', b: 'C', offset: -0.01 },
        ]);
        expect(o.A).toBeCloseTo(0.016667, 6);
        expect(o.B).toBeCloseTo(-0.013333, 6);
        expect(o.C).toBeCloseTo(-0.003333, 6);
    });
    it('keeps zero mean per group and leaves identical neighbours at 0', () => {
        const o = solveOffsets([
            { a: 'A', b: 'B', offset: 0.2 },
            { a: 'C', b: 'D', offset: 0 },
            { a: 'D', b: 'E', offset: 0 },
        ]);
        expect(o.A + o.B).toBeCloseTo(0, 9);
        expect(o.A - o.B).toBeCloseTo(0.2, 9);
        expect([o.C, o.D, o.E]).toEqual([0, 0, 0]);
    });
});
