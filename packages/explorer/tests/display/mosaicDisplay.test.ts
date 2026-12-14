import type { Histogram } from '@roman-explorer/data/@types/levels/Histogram';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import type { ProcessingRecipe } from '@roman-explorer/shared/@types/processingRecipe/ProcessingRecipe';
import type { Step } from '@roman-explorer/shared/@types/processingRecipe/Step';
import type { NormaliseStep } from '@roman-explorer/shared/@types/processingRecipe/steps/input/NormaliseStep';
import { describe, expect, it } from 'vitest';
import {
    PRESETS,
    PROCESSING_RECIPE_INITIAL_STATE,
} from '../../src/store/processingRecipe/processingRecipe.constants';
import type { BackgroundPlane } from '../../src/@types/mosaic/BackgroundPlane';
import { mosaicDisplay } from '../../src/utils/display/mosaicDisplay';

const spreadHues = PROCESSING_RECIPE_INITIAL_STATE.current;
// Two equal bins over asinh(v) in [0, 2]: p50 = sinh(1), p99.5 = sinh(1.99).
const histogram: Histogram = { min: 0, max: 2, counts: [1, 1] };
const SINH_1 = 1.1752012;
const SINH_1_99 = 3.5894192;

/** Normalise at p50 → p99.5, whatever the preset holds, with these overrides. */
function withNormalise(
    processingRecipe: ProcessingRecipe,
    perFilter: NormaliseStep['perFilter'],
): ProcessingRecipe {
    const steps = processingRecipe.steps.map((s) =>
        s.kind === 'normalise' ? { ...s, low: 50, high: 99.5, perFilter } : s,
    );
    return { ...processingRecipe, steps };
}

/** The processing recipe with `step` in place of its own of that kind. */
function withStep(processingRecipe: ProcessingRecipe, step: Step): ProcessingRecipe {
    const steps = processingRecipe.steps.map((s) => (s.kind === step.kind ? step : s));
    return { ...processingRecipe, steps };
}

describe('mosaicDisplay', () => {
    it('takes sky and spread from the pooled percentiles and perFilter overrides win', () => {
        const mix = [{ filter: 'F158' }];
        const [layer] = mosaicDisplay(
            withNormalise(spreadHues, {}),
            mix,
            { F158: histogram },
            {},
            {},
            {},
        ).layers;
        expect(layer.sky).toBeCloseTo(SINH_1, 5);
        expect(layer.spread).toBeCloseTo(SINH_1_99 - SINH_1, 5);
        expect(layer.gain).toBe(1);

        const overridden = withNormalise(spreadHues, { F158: { sky: 1.2 } });
        const [over] = mosaicDisplay(overridden, mix, { F158: histogram }, {}, {}, {}).layers;
        expect(over.sky).toBe(1.2);
        expect(over.spread).toBeCloseTo(SINH_1_99 - SINH_1, 5);
    });

    it('background off empties offsets', () => {
        const offsets = { r1_f158: 0.5 };
        const off = withStep(spreadHues, { kind: 'background', enabled: false });
        expect(mosaicDisplay(spreadHues, [], {}, offsets, {}, {}).offsets).toEqual(offsets);
        expect(mosaicDisplay(off, [], {}, offsets, {}, {}).offsets).toEqual({});
    });

    it("without the gradient step a draw's background is its offset alone (planes ignored)", () => {
        const planes = {
            F158: { centre: [1, 0, 0], coefficients: [0.1, 0.02, -0.01] } as BackgroundPlane,
        };
        const on = withStep(spreadHues, { kind: 'gradient', enabled: true });
        expect(mosaicDisplay(spreadHues, [], {}, {}, {}, planes).planes).toEqual({});
        expect(mosaicDisplay(on, [], {}, {}, {}, planes).planes).toEqual(planes);
    });

    it('mosaicDisplay carries fade k, null while the step is off', () => {
        const withFade = withStep(spreadHues, { kind: 'fade', k: 2.5, enabled: true });
        expect(mosaicDisplay(withFade, [], {}, {}, {}, {}).fade).toBe(2.5);
        const off = withStep(spreadHues, { kind: 'fade', k: 2.5, enabled: false });
        expect(mosaicDisplay(off, [], {}, {}, {}, {}).fade).toBeNull();
    });

    it('a filter without stats is not measured, one without pooled σ has none', () => {
        const mix = [{ filter: 'F106' }, { filter: 'F158' }];
        const sigmas = { F158: [[0.3, 0.1, 0.2], [0.4]] };
        const { layers } = mosaicDisplay(spreadHues, mix, { F158: histogram }, {}, sigmas, {});
        expect(layers.map((l) => [l.filter, l.measured, l.sigmas])).toEqual([
            ['F106', false, []],
            ['F158', true, [0.2, 0.4]],
        ]);
    });

    it('weights groups, not filters', () => {
        const primaries = [
            [0, 0, 1],
            [0, 1, 0],
            [1, 0, 0],
        ];
        const nasaCarina = PRESETS['nasa-carina'];
        const carinaStats = Object.fromEntries(
            (nasaCarina.mix ?? []).map(({ filter }) => [filter, histogram]),
        );
        const grouped = mosaicDisplay(nasaCarina, nasaCarina.mix ?? [], carinaStats, {}, {}, {});
        expect(grouped.groupWeights).toEqual(primaries);
        expect(grouped.layers.map((l) => l.group)).toEqual([0, 0, 1, 1, 2, 2, 2]);

        const three = ['F062', 'F129', 'F213'].map((filter) => ({ filter }));
        const threeStats = { F062: histogram, F129: histogram, F213: histogram };
        const spread = mosaicDisplay(spreadHues, three, threeStats, {}, {}, {});
        expect(spread.groupWeights).toEqual(primaries);
        expect(spread.layers.map((l) => l.group)).toEqual([0, 1, 2]);
    });

    it('a group with no measured layer weighs 0 so the groups that draw still sum to 1', () => {
        const three = ['F062', 'F129', 'F213'].map((filter) => ({ filter }));
        const stats = { F062: histogram, F129: histogram };
        const { groupWeights } = mosaicDisplay(spreadHues, three, stats, {}, {}, {});
        expect(groupWeights[2]).toEqual([0, 0, 0]);
        for (const k of [0, 1, 2]) {
            const sum = groupWeights[0][k] + groupWeights[1][k];
            expect(sum).toBeCloseTo(1, 6);
        }
    });

    it("mosaicDisplay weighs the luminance step's filter 1 and every other layer 0; step off weighs all 0", () => {
        const luminance = { kind: 'luminance' as const, filter: 'F146', amount: 0.6 };
        const mix = [
            { filter: 'F062', color: [0, 0, 1] as Vec3 },
            { filter: 'F146', color: [0, 1, 0] as Vec3 },
            { filter: 'F213', color: [1, 0, 0] as Vec3 },
        ];
        const on = mosaicDisplay(
            withStep(spreadHues, { ...luminance, enabled: true }),
            mix,
            {},
            {},
            {},
            {},
        );
        expect(on.layers.map((l) => [l.filter, l.group, l.luminance])).toEqual([
            ['F062', 0, 0],
            ['F146', 1, 1],
            ['F213', 2, 0],
        ]);
        expect(on.luminance).toBe(0.6);

        const off = mosaicDisplay(
            withStep(spreadHues, { ...luminance, enabled: false }),
            mix,
            {},
            {},
            {},
            {},
        );
        expect(off.layers.map((l) => l.luminance)).toEqual([0, 0, 0]);
        expect(off.luminance).toBe(0);
    });

    it('tone and saturation draw the identity while off, their kept values once on', () => {
        const tone = { kind: 'tone' as const, contrast: 1.4, curve: [0, 0.35, 0.6, 0.8, 1] };
        const saturation = { kind: 'saturation' as const, saturation: 1.2, vibrance: 0.3 };
        const turned = (enabled: boolean) =>
            withStep(withStep(spreadHues, { ...tone, enabled }), { ...saturation, enabled });

        const off = mosaicDisplay(turned(false), [], {}, {}, {}, {});
        expect(off.tone.contrast).toBe(1);
        expect(off.tone.curve).toEqual([0, 0.25, 0.5, 0.75, 1]);
        off.tone.tangents.forEach((m) => expect(m).toBeCloseTo(1, 12));
        expect(off.saturation).toEqual({ saturation: 1, vibrance: 0 });

        const on = mosaicDisplay(turned(true), [], {}, {}, {}, {});
        expect(on.tone.contrast).toBe(1.4);
        expect(on.tone.tangents[2]).not.toBeCloseTo(1, 3);
        expect(on.saturation).toEqual({ saturation: 1.2, vibrance: 0.3 });
    });

    it('balance is null without its step and until every mixed filter is measured', () => {
        const balanced = withStep(spreadHues, { kind: 'balance', enabled: true });
        const mix = [{ filter: 'F106' }, { filter: 'F158' }];
        const both = { F106: histogram, F158: histogram };
        expect(mosaicDisplay(spreadHues, mix, both, {}, {}, {}).balance).toBeNull();
        expect(mosaicDisplay(balanced, mix, { F158: histogram }, {}, {}, {}).balance).toBeNull();
        const anchors = mosaicDisplay(balanced, mix, both, {}, {}, {}).balance;
        expect(anchors?.map((a) => a.group)).toEqual([0, 1]);
    });

    it('local contrast is identity while off, its params once on', () => {
        const step = {
            kind: 'localContrast' as const,
            radius: 30,
            compress: 0.4,
            knee: 0.2,
            detail: 1.3,
        };
        const off = withStep(spreadHues, { ...step, enabled: false });
        expect(mosaicDisplay(off, [], {}, {}, {}, {}).localContrast).toMatchObject({
            compress: 0,
            detail: 1,
        });
        const on = withStep(spreadHues, { ...step, enabled: true });
        expect(mosaicDisplay(on, [], {}, {}, {}, {}).localContrast).toEqual({
            radius: 30,
            compress: 0.4,
            knee: 0.2,
            detail: 1.3,
        });
    });
});
