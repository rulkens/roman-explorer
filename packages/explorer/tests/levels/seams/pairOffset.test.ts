import { describe, expect, it } from 'vitest';
import { cutEdges } from '@roman-explorer/data/utils/levels/cutEdges';
import { pairOffset } from '../../../src/utils/seams/pairOffset';

const N = 16;
const BIN = 4;
const OVERLAP = 8;

/** A square image whose value varies smoothly with position. */
function ramp(shift: number): { width: number; height: number; data: Float32Array } {
    const data = new Float32Array(N * N);
    for (let r = 0; r < N; r++)
        for (let c = 0; c < N; c++) data[r * N + c] = r * 0.5 + c * 0.1 + shift;
    return { width: N, height: N, data };
}

describe('pairOffset', () => {
    it('recovers a known constant', () => {
        // B is a tile whose low-x border shows the sky A shows on its high-x border: B(col i) = A(col N-OVERLAP+i) - 0.03
        const a = ramp(0);
        const b = ramp(0);
        for (let r = 0; r < N; r++)
            for (let i = 0; i < OVERLAP; i++)
                b.data[r * N + i] = a.data[r * N + (N - OVERLAP + i)] - 0.03;
        b.data[3] = NaN;
        const offset = pairOffset(cutEdges(a, OVERLAP, BIN), cutEdges(b, OVERLAP, BIN), 'xHigh');
        expect(offset?.offset).toBeCloseTo(0.03, 6);
    });
    it('skips a saturated (+Infinity) position: a star core is not sky', () => {
        // 2-wide strips, sides in EDGE_SIDES order (xLow, xHigh, yLow, yHigh): A's xHigh is [Inf, 0.5], B's xLow [0.1, 0.2].
        const a = {
            width: 2,
            height: 4,
            data: new Float32Array([0, 0, Infinity, 0.5, 0, 0, 0, 0]),
        };
        const b = { width: 2, height: 4, data: new Float32Array([0.1, 0.2, 0, 0, 0, 0, 0, 0]) };
        expect(pairOffset(a, b, 'xHigh')?.offset).toBeCloseTo(0.3, 6);
    });
    it("gives the median's error: 1.4826 · MAD / √n", () => {
        // A's xHigh row minus B's xLow row is [1, 2, 3, 10]: median 2.5, |d - 2.5| = [1.5, 0.5, 0.5, 7.5], MAD 1.
        const a = {
            width: 4,
            height: 4,
            data: new Float32Array([0, 0, 0, 0, 1, 2, 3, 10, 0, 0, 0, 0, 0, 0, 0, 0]),
        };
        const b = { width: 4, height: 4, data: new Float32Array(16) };
        expect(pairOffset(a, b, 'xHigh')).toEqual({
            offset: 2.5,
            sigma: expect.closeTo(0.7413, 4),
        });
    });
    it('is null when nothing is finite in both', () => {
        const nan = { width: 2, height: 4, data: new Float32Array(8).fill(NaN) };
        expect(pairOffset(nan, nan, 'yLow')).toBeNull();
    });
});
