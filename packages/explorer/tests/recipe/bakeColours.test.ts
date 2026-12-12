import { describe, expect, it } from 'vitest';
import { PRESETS } from '../../src/store/recipe/recipe.constants';
import { bakeColours } from '../../src/utils/recipe/bakeColours';
import { stepOf } from '../../src/utils/recipe/stepOf';

const spread = PRESETS['spread-hues'];

describe('bakeColours', () => {
    it('saving bakes overrides into fixed colours', () => {
        const baked = bakeColours(spread, [
            { filter: 'F106' },
            { filter: 'F158', color: [1, 0, 1] },
        ]);
        expect(stepOf(baked, 'colour')).toEqual({
            kind: 'colour',
            mode: 'fixed',
            colours: { F106: [0, 0, 1], F158: [1, 0, 1] },
        });
        expect(stepOf(baked, 'stretch')).toEqual(stepOf(spread, 'stretch'));
    });

    it('a mix without picks leaves the recipe as it is', () => {
        expect(bakeColours(spread, [{ filter: 'F106' }, { filter: 'F158' }])).toEqual(spread);
    });

    it('a colour map ignores picks, so it stays a colour map', () => {
        const colormap = PRESETS['mast-like'];
        expect(bakeColours(colormap, [{ filter: 'F106', color: [1, 0, 0] }])).toEqual(colormap);
    });

    it('fixed keeps the colours of filters outside this mix', () => {
        const fixed = PRESETS['fixed-hues'];
        const before = stepOf(fixed, 'colour');
        if (before.mode !== 'fixed') throw new Error('fixed-hues is not fixed');
        const [kept] = Object.keys(before.colours).filter((f) => f !== 'F106');
        const after = stepOf(bakeColours(fixed, [{ filter: 'F106', color: [1, 0, 0] }]), 'colour');
        expect(after).toMatchObject({ mode: 'fixed', colours: { F106: [1, 0, 0] } });
        if (after.mode === 'fixed') expect(after.colours[kept]).toEqual(before.colours[kept]);
    });
});
