import type { Recipe } from '@roman-explorer/shared/@types/recipe/Recipe';
import { describe, expect, it } from 'vitest';
import { PRESET_RECIPES } from '../../src/recipes/presets/presets.constants';
import { DEFAULT_RECIPE_ID, STEP_REGISTRY } from '../../src/recipes/recipes.constants';
import { parseRecipe } from '../../src/utils/recipe/parseRecipe';

const file = (steps: unknown[], version: unknown = 1) => ({
    version,
    id: 'x',
    name: 'X',
    updatedAt: '2026-12-12T00:00:00.000Z',
    steps,
});

describe('parseRecipe', () => {
    it('every preset parses', () => {
        for (const preset of PRESET_RECIPES) {
            const out = parseRecipe(preset);
            expect(Array.isArray(out)).toBe(false);
            expect((out as Recipe).steps.map((s) => s.kind)).toEqual([
                'background',
                'normalise',
                'stretch',
                'colour',
                'combine',
                'display',
            ]);
        }
    });

    it('an unknown version returns one issue and no recipe', () => {
        const out = parseRecipe(file([{ kind: 'nonsense' }], 2));
        expect(out).toEqual([{ step: null, message: expect.stringContaining('version 2') }]);
    });

    it('an unknown step kind is named in the issue', () => {
        const out = parseRecipe(file([{ kind: 'sharpen' }]));
        expect(out).toEqual([{ step: 0, message: expect.stringContaining('sharpen') }]);
    });

    it('a kind listed twice is an issue', () => {
        const out = parseRecipe(
            file([
                { kind: 'combine', mode: 'add' },
                { kind: 'combine', mode: 'add' },
            ]),
        );
        expect(out).toEqual([{ step: 1, message: expect.stringContaining('combine') }]);
    });

    it('colormap with lupton is rejected on the colour step', () => {
        const out = parseRecipe(
            file([{ kind: 'stretch' }, { kind: 'colour', mode: 'colormap', map: 'grey' }]),
        );
        expect(out).toEqual([{ step: 1, message: 'Colour map needs Combine set to Add' }]);
    });

    it('a missing param takes its registry default', () => {
        const out = parseRecipe(file([{ kind: 'stretch', curve: 'log' }])) as Recipe;
        expect(out.steps.find((s) => s.kind === 'stretch')).toEqual({
            kind: 'stretch',
            curve: 'log',
            black: 0,
            white: 1,
            softness: 0.05,
        });
    });

    it('a missing required step is added in order, an optional one stays out', () => {
        const out = parseRecipe(file([{ kind: 'display', gain: 2, opacity: 1 }])) as Recipe;
        expect(out.steps.map((s) => s.kind)).toEqual([
            'normalise',
            'stretch',
            'colour',
            'combine',
            'display',
        ]);
    });

    it('a param of the wrong type, out of range or off its list names the step and field', () => {
        const out = parseRecipe(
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

    it('a per-filter number that is not finite, or a spread not above 0, names the filter', () => {
        const perFilter = { F158: { sky: 'x' }, F062: { spread: 0 }, F087: { gain: 1e999 } };
        const out = parseRecipe(file([{ kind: 'normalise', perFilter }]));
        expect(out).toEqual([
            { step: 0, message: expect.stringMatching(/Normalise.*F158.*Sky/) },
            { step: 0, message: expect.stringMatching(/Normalise.*F062.*Spread/) },
            { step: 0, message: expect.stringMatching(/Normalise.*F087.*Gain/) },
        ]);
        const notTable = parseRecipe(file([{ kind: 'normalise', perFilter: [] }]));
        expect(notTable).toEqual(
            ['Sky', 'Spread', 'Gain'].map((f) => ({
                step: 0,
                message: expect.stringMatching(new RegExp(`Normalise: ${f}.*table`)),
            })),
        );
    });

    it('a black at or above white, or a low at or above high, is an issue', () => {
        const out = parseRecipe(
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
        const out = parseRecipe(file([{ kind: 'constructor' }]));
        expect(out).toEqual([{ step: 0, message: expect.stringContaining('constructor') }]);
    });

    it('two parses never share objects', () => {
        const first = parseRecipe(file([])) as Recipe;
        const normalise = first.steps.find((s) => s.kind === 'normalise');
        if (normalise?.kind === 'normalise') normalise.perFilter.F158 = { gain: 9 };
        const second = parseRecipe(file([])) as Recipe;
        const again = second.steps.find((s) => s.kind === 'normalise');
        expect(again?.kind === 'normalise' && again.perFilter).toEqual({});
    });

    it('a missing id or name is an issue', () => {
        const { id: _id, ...noId } = file([]);
        const { name: _name, ...noName } = file([]);
        expect(parseRecipe(noId)).toEqual([{ step: null, message: expect.stringContaining('id') }]);
        expect(parseRecipe(noName)).toEqual([
            { step: null, message: expect.stringContaining('name') },
        ]);
    });

    it('preset ids are unique and the default is one of them', () => {
        const ids = PRESET_RECIPES.map((p) => (p as Recipe).id);
        expect(ids).toContain(DEFAULT_RECIPE_ID);
        expect(new Set(ids).size).toBe(ids.length);
    });

    it('never mutates its input', () => {
        const input = JSON.parse(JSON.stringify(file([{ kind: 'stretch' }])));
        const frozen = JSON.stringify(input);
        parseRecipe(input);
        expect(JSON.stringify(input)).toBe(frozen);
    });
});

describe('STEP_REGISTRY', () => {
    it('registry invariants', () => {
        const defs = Object.entries(STEP_REGISTRY);
        for (const [, def] of defs) expect(def.label).not.toBe('');
        expect(new Set(defs.map(([, d]) => d.order)).size).toBe(defs.length);
    });
});
