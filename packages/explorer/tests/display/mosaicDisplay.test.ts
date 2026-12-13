import type { Histogram } from '@roman-explorer/data/@types/levels/Histogram';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import type { ProcessingRecipe } from '@roman-explorer/shared/@types/processingRecipe/ProcessingRecipe';
import type { NormaliseStep } from '@roman-explorer/shared/@types/processingRecipe/steps/NormaliseStep';
import { describe, expect, it } from 'vitest';
import nasaCarina from '../../src/processingRecipes/presets/nasa-carina.json';
import { STEP_REGISTRY } from '../../src/processingRecipes/processingRecipes.constants';
import { PROCESSING_RECIPE_INITIAL_STATE } from '../../src/store/processingRecipe/processingRecipe.constants';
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

describe('mosaicDisplay', () => {
    it('takes sky and spread from the pooled percentiles and perFilter overrides win', () => {
        const mix = [{ filter: 'F158' }];
        const [layer] = mosaicDisplay(
            withNormalise(spreadHues, {}),
            mix,
            { F158: histogram },
            {},
            {},
        ).layers;
        expect(layer.sky).toBeCloseTo(SINH_1, 5);
        expect(layer.spread).toBeCloseTo(SINH_1_99 - SINH_1, 5);
        expect(layer.gain).toBe(1);

        const overridden = withNormalise(spreadHues, { F158: { sky: 1.2 } });
        const [over] = mosaicDisplay(overridden, mix, { F158: histogram }, {}, {}).layers;
        expect(over.sky).toBe(1.2);
        expect(over.spread).toBeCloseTo(SINH_1_99 - SINH_1, 5);
    });

    it('background off empties offsets', () => {
        const offsets = { r1_f158: 0.5 };
        const off = {
            ...spreadHues,
            steps: spreadHues.steps.filter((s) => s.kind !== 'background'),
        };
        expect(mosaicDisplay(spreadHues, [], {}, offsets, {}).offsets).toEqual(offsets);
        expect(mosaicDisplay(off, [], {}, offsets, {}).offsets).toEqual({});
    });

    it('mosaicDisplay carries fade k, null without the step', () => {
        const withFade = {
            ...spreadHues,
            steps: [...spreadHues.steps, { kind: 'fade' as const, k: 2.5 }],
        };
        expect(mosaicDisplay(withFade, [], {}, {}, {}).fade).toBe(2.5);
        expect(mosaicDisplay(spreadHues, [], {}, {}, {}).fade).toBeNull();
    });

    it('a filter without stats is not measured, one without pooled σ has none', () => {
        const mix = [{ filter: 'F106' }, { filter: 'F158' }];
        const sigmas = { F158: [[0.3, 0.1, 0.2], [0.4]] };
        const { layers } = mosaicDisplay(spreadHues, mix, { F158: histogram }, {}, sigmas);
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
        const grouped = mosaicDisplay(
            nasaCarina as ProcessingRecipe,
            (nasaCarina as ProcessingRecipe).mix ?? [],
            {},
            {},
            {},
        );
        expect(grouped.groupWeights).toEqual(primaries);
        expect(grouped.layers.map((l) => l.group)).toEqual([0, 0, 1, 1, 2, 2, 2]);

        const three = ['F062', 'F129', 'F213'].map((filter) => ({ filter }));
        const spread = mosaicDisplay(spreadHues, three, {}, {}, {});
        expect(spread.groupWeights).toEqual(primaries);
        expect(spread.layers.map((l) => l.group)).toEqual([0, 1, 2]);
    });

    it('the luminance layer gets its own group; amount 0 when its filter is not mixed', () => {
        const luminance = { kind: 'luminance' as const, filter: 'F146', amount: 0.6 };
        const lrgb = { ...spreadHues, steps: [...spreadHues.steps, luminance] };
        const mix = [
            { filter: 'F062', color: [0, 0, 1] as Vec3 },
            { filter: 'F146' },
            { filter: 'F213', color: [1, 0, 0] as Vec3 },
        ];
        const shown = mosaicDisplay(lrgb, mix, {}, {}, {});
        expect(shown.layers.map((l) => [l.filter, l.group])).toEqual([
            ['F062', 0],
            ['F146', 'luminance'],
            ['F213', 1],
        ]);
        expect(shown.groupWeights).toHaveLength(2);
        expect(shown.luminance).toBe(0.6);

        const unmixed = mosaicDisplay(lrgb, [mix[0], mix[2]], {}, {}, {});
        expect(unmixed.luminance).toBe(0);
        expect(mosaicDisplay(spreadHues, mix, {}, {}, {}).luminance).toBe(0);
    });

    it('tone and saturation are identity without their steps', () => {
        // Registry defaults off the identity: an absent step must still draw the identity.
        const { tone, saturation } = STEP_REGISTRY;
        const defaults = [tone.defaults, saturation.defaults] as const;
        tone.defaults = { kind: 'tone', contrast: 1.5, curve: [0.1, 0.3, 0.5, 0.7, 0.9] };
        saturation.defaults = { kind: 'saturation', saturation: 1.5, vibrance: 0.5 };
        try {
            const absent = mosaicDisplay(spreadHues, [], {}, {}, {});
            expect(absent.tone.contrast).toBe(1);
            expect(absent.tone.curve).toEqual([0, 0.25, 0.5, 0.75, 1]);
            absent.tone.tangents.forEach((m) => expect(m).toBeCloseTo(1, 12));
            expect(absent.saturation).toEqual({ saturation: 1, vibrance: 0 });
        } finally {
            [tone.defaults, saturation.defaults] = defaults;
        }

        const steps = [
            ...spreadHues.steps,
            { kind: 'tone' as const, contrast: 1.4, curve: [0, 0.35, 0.6, 0.8, 1] },
            { kind: 'saturation' as const, saturation: 1.2, vibrance: 0.3 },
        ];
        const present = mosaicDisplay({ ...spreadHues, steps }, [], {}, {}, {});
        expect(present.tone.contrast).toBe(1.4);
        expect(present.tone.tangents[2]).not.toBeCloseTo(1, 3);
        expect(present.saturation).toEqual({ saturation: 1.2, vibrance: 0.3 });
    });

    it('balance is null without its step and until every mixed filter is measured', () => {
        const balanced = {
            ...spreadHues,
            steps: [...spreadHues.steps, { kind: 'balance' as const }],
        };
        const mix = [{ filter: 'F106' }, { filter: 'F158' }];
        const both = { F106: histogram, F158: histogram };
        expect(mosaicDisplay(spreadHues, mix, both, {}, {}).balance).toBeNull();
        expect(mosaicDisplay(balanced, mix, { F158: histogram }, {}, {}).balance).toBeNull();
        const anchors = mosaicDisplay(balanced, mix, both, {}, {}).balance;
        expect(anchors?.map((a) => a.group)).toEqual([0, 1]);
    });

    it('local contrast is identity without its step, its params with it', () => {
        expect(mosaicDisplay(spreadHues, [], {}, {}, {}).localContrast).toMatchObject({
            compress: 0,
            detail: 1,
        });
        const step = {
            kind: 'localContrast' as const,
            radius: 30,
            compress: 0.4,
            knee: 0.2,
            detail: 1.3,
        };
        const steps = [...spreadHues.steps, step];
        expect(mosaicDisplay({ ...spreadHues, steps }, [], {}, {}, {}).localContrast).toEqual({
            radius: 30,
            compress: 0.4,
            knee: 0.2,
            detail: 1.3,
        });
    });
});
