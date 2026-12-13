import type { ProcessingRecipe } from '@roman-explorer/shared/@types/processingRecipe/ProcessingRecipe';
import { describe, expect, it } from 'vitest';
import { PRESET_PROCESSING_RECIPES } from '../../src/processingRecipes/presets/presets.constants';
import {
    DEFAULT_PROCESSING_RECIPE_ID,
    STEP_REGISTRY,
} from '../../src/processingRecipes/processingRecipes.constants';
import { parseProcessingRecipe } from '../../src/utils/processingRecipe/parseProcessingRecipe';

const file = (steps: unknown[], version: unknown = 2, mix: unknown = null) => ({
    version,
    id: 'x',
    name: 'X',
    updatedAt: '2026-12-12T00:00:00.000Z',
    mix,
    steps,
});
const mixOf = (out: ProcessingRecipe | unknown[]) => (out as ProcessingRecipe).mix;

describe('parseProcessingRecipe', () => {
    it('every preset parses', () => {
        for (const preset of PRESET_PROCESSING_RECIPES) {
            const out = parseProcessingRecipe(preset);
            expect(Array.isArray(out)).toBe(false);
            // Every step survives as the file wrote it: nothing filled in from a registry default.
            expect((out as ProcessingRecipe).steps).toEqual((preset as ProcessingRecipe).steps);
            expect(mixOf(out)).toEqual((preset as ProcessingRecipe).mix);
        }
    });

    it('an unknown version returns one issue and no processing recipe', () => {
        const out = parseProcessingRecipe(file([{ kind: 'nonsense' }], 3));
        expect(out).toEqual([{ step: null, message: expect.stringContaining('version 3') }]);
    });

    it('a mix entry naming no imaging filter, repeating one, or with a colour outside 0–1 is an issue', () => {
        const bad = [
            [{ filter: 'F999' }],
            [{ filter: 'F158' }, { filter: 'F158', color: [1, 0, 0] }],
            [{ filter: 'F158', color: [1.5, 0, 0] }],
        ];
        for (const mix of bad)
            expect(parseProcessingRecipe(file([], 2, mix))).toEqual([
                { step: null, message: expect.stringContaining('Mix entry') },
            ]);
    });

    it('a rule issue reports the file index of its step, past a skipped one', () => {
        const out = parseProcessingRecipe(
            file([{ kind: 'bogus' }, { kind: 'colour', mode: 'colormap', map: 'grey' }]),
        );
        expect(out).toEqual([
            { step: 0, message: expect.stringContaining("Unknown step kind 'bogus'") },
            { step: 1, message: 'Colour map needs Combine set to Add' },
        ]);
    });

    it('a processing recipe without a mix key gets the area default, as mix null', () => {
        const { mix: _, ...noMix } = file([]);
        expect(mixOf(parseProcessingRecipe(noMix))).toBeNull();
    });

    it('the mix comes out in filter order', () => {
        const out = parseProcessingRecipe(file([], 2, [{ filter: 'F213' }, { filter: 'F062' }]));
        expect(mixOf(out)).toEqual([{ filter: 'F062' }, { filter: 'F213' }]);
    });

    it('an unknown step kind is named in the issue', () => {
        const out = parseProcessingRecipe(file([{ kind: 'sharpen' }]));
        expect(out).toEqual([{ step: 0, message: expect.stringContaining('sharpen') }]);
    });

    it('a kind listed twice is an issue', () => {
        const out = parseProcessingRecipe(
            file([
                { kind: 'combine', mode: 'add' },
                { kind: 'combine', mode: 'add' },
            ]),
        );
        expect(out).toEqual([{ step: 1, message: expect.stringContaining('combine') }]);
    });

    it('colormap with lupton is rejected on the colour step', () => {
        const out = parseProcessingRecipe(
            file([{ kind: 'stretch' }, { kind: 'colour', mode: 'colormap', map: 'grey' }]),
        );
        expect(out).toEqual([{ step: 1, message: 'Colour map needs Combine set to Add' }]);
    });

    it('screen parses', () => {
        const out = parseProcessingRecipe(
            file([{ kind: 'combine', mode: 'screen' }]),
        ) as ProcessingRecipe;
        expect(out.steps.find((s) => s.kind === 'combine')).toEqual({
            kind: 'combine',
            mode: 'screen',
        });
    });

    it('colormap with screen is rejected on the colour step', () => {
        const out = parseProcessingRecipe(
            file([
                { kind: 'colour', mode: 'colormap', map: 'grey' },
                { kind: 'combine', mode: 'screen' },
            ]),
        );
        expect(out).toEqual([{ step: 0, message: 'Colour map needs Combine set to Add' }]);
    });

    it('luminance or balance with a colour map is rejected', () => {
        const map = [
            { kind: 'colour', mode: 'colormap', map: 'grey' },
            { kind: 'combine', mode: 'add' },
        ];
        const lit = parseProcessingRecipe(
            file([...map, { kind: 'luminance', filter: 'F146', amount: 1 }]),
        );
        expect(lit).toEqual([{ step: 2, message: 'Luminance needs Colour set to Filter hues' }]);
        const balanced = parseProcessingRecipe(file([...map, { kind: 'balance' }]));
        expect(balanced).toEqual([{ step: 2, message: 'Balance needs Colour set to Filter hues' }]);
    });

    it('a falling curve is rejected on the tone step', () => {
        const out = parseProcessingRecipe(
            file([{ kind: 'tone', contrast: 1, curve: [0, 0.6, 0.5, 0.8, 1] }]),
        );
        expect(out).toEqual([
            {
                step: 0,
                message: 'Tone: Curve points must rise from left to right, each from 0 to 1',
            },
        ]);
    });

    it('a curve of four points is rejected', () => {
        const out = parseProcessingRecipe(file([{ kind: 'tone', curve: [0, 0.3, 0.7, 1] }]));
        expect(out).toEqual([{ step: 0, message: expect.stringContaining('Curve points') }]);
    });

    it('a missing param takes its registry default', () => {
        const out = parseProcessingRecipe(
            file([{ kind: 'stretch', curve: 'log' }]),
        ) as ProcessingRecipe;
        expect(out.steps.find((s) => s.kind === 'stretch')).toEqual({
            ...STEP_REGISTRY.stretch.defaults,
            curve: 'log',
        });
    });

    it('a stretch without soften parses to fixed', () => {
        const stretch = { kind: 'stretch', curve: 'asinh', black: 0, white: 1, softness: 0.1 };
        const out = parseProcessingRecipe(file([stretch])) as ProcessingRecipe;
        expect(out.steps.find((s) => s.kind === 'stretch')).toMatchObject({ soften: 'fixed' });
    });

    it('a processing recipe with fade lists it between normalise and stretch', () => {
        const out = parseProcessingRecipe(
            file([{ kind: 'stretch' }, { kind: 'fade' }]),
        ) as ProcessingRecipe;
        expect(out.steps.map((s) => s.kind).slice(0, 3)).toEqual(['normalise', 'fade', 'stretch']);
        expect(out.steps[1]).toEqual({ kind: 'fade', k: 2 });
    });

    it('localContrast and balance parse; an old processing recipe parses unchanged', () => {
        const out = parseProcessingRecipe(
            file([
                { kind: 'tone', contrast: 1, curve: [0, 0.25, 0.5, 0.75, 1] },
                { kind: 'localContrast', radius: 30 },
                { kind: 'balance' },
            ]),
        ) as ProcessingRecipe;
        // Missing params from the registry; both run after luminance's place and before tone.
        expect(out.steps.map((s) => s.kind).slice(-4)).toEqual([
            'balance',
            'localContrast',
            'tone',
            'display',
        ]);
        expect(out.steps.at(-3)).toEqual({
            kind: 'localContrast',
            radius: 30,
            compress: 0.5,
            knee: 0.25,
            detail: 1,
        });
        expect(parseProcessingRecipe(file([{ kind: 'localContrast', radius: 200 }]))).toEqual([
            { step: 0, message: 'Local contrast: Radius must be a number from 2 to 120' },
        ]);

        // A Phase D processing recipe (tone and saturation after luminance's place) keeps its steps as they were.
        const old = PRESET_PROCESSING_RECIPES.map((p) => p as ProcessingRecipe).find((p) =>
            p.steps.some((step) => step.kind === 'saturation'),
        )!;
        expect((parseProcessingRecipe(old) as ProcessingRecipe).steps).toEqual(old.steps);
    });

    it('a missing required step is added in order, an optional one stays out', () => {
        const out = parseProcessingRecipe(
            file([{ kind: 'display', gain: 2, opacity: 1 }]),
        ) as ProcessingRecipe;
        expect(out.steps.map((s) => s.kind)).toEqual([
            'normalise',
            'stretch',
            'colour',
            'combine',
            'display',
        ]);
    });

    it('a param of the wrong type, out of range or off its list names the step and field', () => {
        const out = parseProcessingRecipe(
            file([
                { kind: 'stretch', curve: 'cubic', softness: 'x' },
                { kind: 'display', gain: 0 },
            ]),
        );
        expect(out).toEqual([
            { step: 0, message: expect.stringMatching(/Stretch.*Curve/) },
            { step: 0, message: expect.stringMatching(/Stretch.*Softness/) },
            { step: 1, message: expect.stringMatching(/Display.*Gain/) },
        ]);
    });

    it('white reaches far past the high percentile, but not without bound', () => {
        const wide = parseProcessingRecipe(
            file([{ kind: 'stretch', white: 20 }]),
        ) as ProcessingRecipe;
        expect(wide.steps.find((s) => s.kind === 'stretch')).toMatchObject({ white: 20 });
        const low = parseProcessingRecipe(
            file([{ kind: 'stretch', white: 0.05 }]),
        ) as ProcessingRecipe;
        expect(low.steps.find((s) => s.kind === 'stretch')).toMatchObject({ white: 0.05 });
        expect(parseProcessingRecipe(file([{ kind: 'stretch', white: 150 }]))).toEqual([
            { step: 0, message: expect.stringMatching(/Stretch.*White/) },
        ]);
    });

    it('a per-filter number that is not finite, or a spread not above 0, names the filter', () => {
        const perFilter = { F158: { sky: 'x' }, F062: { spread: 0 }, F087: { gain: 1e999 } };
        const out = parseProcessingRecipe(file([{ kind: 'normalise', perFilter }]));
        expect(out).toEqual([
            { step: 0, message: expect.stringMatching(/Normalise.*F158.*Sky/) },
            { step: 0, message: expect.stringMatching(/Normalise.*F062.*Spread/) },
            { step: 0, message: expect.stringMatching(/Normalise.*F087.*Gain/) },
        ]);
        const notTable = parseProcessingRecipe(file([{ kind: 'normalise', perFilter: [] }]));
        expect(notTable).toEqual(
            ['Sky', 'Spread', 'Gain'].map((f) => ({
                step: 0,
                message: expect.stringMatching(new RegExp(`Normalise: ${f}.*table`)),
            })),
        );
    });

    it('a black at or above white, or a low at or above high, is an issue', () => {
        const out = parseProcessingRecipe(
            file([
                { kind: 'normalise', low: 60, high: 60 },
                { kind: 'stretch', black: 0.8, white: 0.2 },
            ]),
        );
        expect(out).toEqual([
            { step: 0, message: expect.stringMatching(/Normalise.*Low.*High/) },
            { step: 1, message: expect.stringMatching(/Stretch.*Black.*White/) },
        ]);
    });

    it('a name inherited from Object.prototype is an unknown step kind', () => {
        const out = parseProcessingRecipe(file([{ kind: 'constructor' }]));
        expect(out).toEqual([{ step: 0, message: expect.stringContaining('constructor') }]);
    });

    it('two parses never share objects', () => {
        const first = parseProcessingRecipe(file([])) as ProcessingRecipe;
        const normalise = first.steps.find((s) => s.kind === 'normalise');
        if (normalise?.kind === 'normalise') normalise.perFilter.F158 = { gain: 9 };
        const second = parseProcessingRecipe(file([])) as ProcessingRecipe;
        const again = second.steps.find((s) => s.kind === 'normalise');
        expect(again?.kind === 'normalise' && again.perFilter).toEqual({});
    });

    it('a missing id or name is an issue', () => {
        const { id: _id, ...noId } = file([]);
        const { name: _name, ...noName } = file([]);
        expect(parseProcessingRecipe(noId)).toEqual([
            { step: null, message: expect.stringContaining('id') },
        ]);
        expect(parseProcessingRecipe(noName)).toEqual([
            { step: null, message: expect.stringContaining('name') },
        ]);
    });

    it('preset ids are unique and the default is one of them', () => {
        const ids = PRESET_PROCESSING_RECIPES.map((p) => (p as ProcessingRecipe).id);
        expect(ids).toContain(DEFAULT_PROCESSING_RECIPE_ID);
        expect(new Set(ids).size).toBe(ids.length);
    });

    it('never mutates its input', () => {
        const input = JSON.parse(JSON.stringify(file([{ kind: 'stretch' }])));
        const frozen = JSON.stringify(input);
        parseProcessingRecipe(input);
        expect(JSON.stringify(input)).toBe(frozen);
    });
});

describe('STEP_REGISTRY', () => {
    it('registry invariants', () => {
        for (const def of Object.values(STEP_REGISTRY)) expect(def.label).not.toBe('');
    });

    it('every showWhen names a choice of its own step and one of its options', () => {
        for (const [kind, def] of Object.entries(STEP_REGISTRY)) {
            for (const field of def.fields) {
                if (field.type !== 'number' || !field.showWhen) continue;
                const { key, equals } = field.showWhen;
                const choice = def.fields.find((f) => f.key === key);
                expect(choice?.type, `${kind}.${field.key} showWhen ${key}`).toBe('choice');
                if (choice?.type === 'choice')
                    expect(choice.options.map((o) => o.value)).toContain(equals);
            }
        }
    });
});
