import { describe, expect, it } from 'vitest';
import { previewValue } from '../../src/utils/mosaic/previewValue';

// afmhot at byte value v: R = 2v, G = 2v - 127.5, B = 2v - 255, each clipped to 0..255.
const afmhot = (v: number): [number, number, number] =>
    [2 * v, 2 * v - 127.5, 2 * v - 255].map((c) => Math.min(255, Math.max(0, c))) as [
        number,
        number,
        number,
    ];

describe('previewValue', () => {
    it('inverts the heat map on each of its stretches', () => {
        for (const v of [0, 40, 100, 160, 220, 255]) {
            expect(previewValue(...afmhot(v))).toBeCloseTo(v, 6);
        }
    });
});
