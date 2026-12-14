import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import { describe, expect, it } from 'vitest';
import type { LayerParams } from '../../src/@types/overlay/LayerParams';
import { luminanceWeights } from '../../src/utils/display/luminanceWeights';

const layer = (filter: FilterId, sigma: number, spread: number, gain: number): LayerParams => ({
    filter,
    group: 0,
    luminance: 0,
    sky: 0,
    spread,
    gain,
    measured: true,
    sigmas: Number.isNaN(sigma) ? [] : [sigma],
});
const A = layer('F106', 0.1, 1, 1);
const B = layer('F158', 0.4, 4, 2);
const step = (filter: FilterId | 'mix') => ({ kind: 'luminance' as const, filter, amount: 1 });

describe('luminanceWeights', () => {
    it('a named filter weighs 1 and the others 0', () => {
        expect(luminanceWeights(step('F158'), [A, B])).toEqual({ F106: 0, F158: 1 });
    });

    it("'mix' weighs each filter by its ungained inverse variance over its gain, mean 1", () => {
        const w = luminanceWeights(step('mix'), [A, B]);
        expect(w.F106).toBeCloseTo(4 / 3, 9);
        expect(w.F158).toBeCloseTo(2 / 3, 9);
    });

    it('equal σ at gains 0.5 and 1: the lower gain weighs twice as much, so both add the same signal', () => {
        const w = luminanceWeights(step('mix'), [
            layer('F106', 0.1, 1, 0.5),
            layer('F158', 0.1, 1, 1),
        ]);
        expect(w.F106).toBeCloseTo(4 / 3, 9);
        expect(w.F158).toBeCloseTo(2 / 3, 9);
    });

    it('a filter without σ₀ weighs 1', () => {
        const w = luminanceWeights(step('mix'), [A, B, layer('F213', NaN, 1, 1)]);
        expect(w.F213).toBe(1);
        expect(w.F106).toBeCloseTo(4 / 3, 9);
    });

    it('the step off weighs every filter 0', () => {
        expect(luminanceWeights(undefined, [A, B])).toEqual({ F106: 0, F158: 0 });
    });

    it('a named filter with gain 0 still weighs 1 and the rest 0', () => {
        const w = luminanceWeights(step('F158'), [A, layer('F158', 0.4, 4, 0)]);
        expect(w).toEqual({ F106: 0, F158: 1 });
    });

    it("'mix' with a gain-0 layer weighs it at the gain floor (precisions 100 and 1e5, mean 50050)", () => {
        const w = luminanceWeights(step('mix'), [A, layer('F158', 0.4, 4, 0)]);
        expect(w.F106).toBeCloseTo(2 / 1001, 9);
        expect(w.F158).toBeCloseTo(2000 / 1001, 9);
    });
});
