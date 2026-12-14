import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import type { ProcessingRecipe } from '@roman-explorer/shared/@types/processingRecipe/ProcessingRecipe';
import { describe, expect, it } from 'vitest';
import {
    processingRecipeChosen,
    stepEnabled,
    stepPatched,
    stepReplaced,
    stepReset,
} from '../../src/store/processingRecipe/actions';
import { processingRecipeSlice } from '../../src/store/processingRecipe/processingRecipeSlice';
import { COLOUR_MODES } from '../../src/processingRecipes/steps/colour/colourStep.constants';
import { mosaicDisplay } from '../../src/utils/display/mosaicDisplay';
import { drawnRecipe } from '../../src/utils/processingRecipe/drawnRecipe';
import { parseProcessingRecipe } from '../../src/utils/processingRecipe/parseProcessingRecipe';
import { stepOf } from '../../src/utils/processingRecipe/steps/stepOf';

const { reducer } = processingRecipeSlice;
const mix = [
    { filter: 'F062', color: [0, 0, 1] as Vec3 },
    { filter: 'F146' },
    { filter: 'F213', color: [1, 0, 0] as Vec3 },
];

describe('drawnRecipe', () => {
    it('under a colour map Combine draws as Add and Luminance and Balance as off; the stored steps stay', () => {
        let state = reducer(undefined, processingRecipeChosen('spread-hues'));
        state = reducer(state, stepPatched({ kind: 'combine', patch: { mode: 'screen' } }));
        state = reducer(state, stepEnabled({ kind: 'luminance', on: true }));
        state = reducer(state, stepEnabled({ kind: 'balance', on: true }));
        state = reducer(state, stepReplaced(COLOUR_MODES.colormap));
        const drawn = drawnRecipe(state.current, mix);
        expect(stepOf(drawn, 'combine').mode).toBe('add');
        expect(stepOf(drawn, 'luminance').enabled).toBe(false);
        expect(stepOf(drawn, 'balance').enabled).toBe(false);
        expect(stepOf(state.current, 'combine').mode).toBe('screen');
        expect(stepOf(state.current, 'luminance').enabled).toBe(true);
    });

    it('resetting Combine under a colour map leaves a recipe that parses and draws Add', () => {
        let state = reducer(undefined, processingRecipeChosen('spread-hues'));
        state = reducer(state, stepReplaced(COLOUR_MODES.colormap));
        state = reducer(state, stepPatched({ kind: 'combine', patch: { mode: 'add' } }));
        state = reducer(state, stepReset('combine'));
        expect(stepOf(state.current, 'combine').mode).toBe('lupton');
        const parsed = parseProcessingRecipe(state.current) as ProcessingRecipe;
        expect(Array.isArray(parsed)).toBe(false);
        expect(mosaicDisplay(parsed, mix, {}, {}, {}, {}).combine).toBe('add');
    });

    it('a luminance filter the area lacks draws with the widest mixed filter', () => {
        const state = reducer(undefined, stepEnabled({ kind: 'luminance', on: true }));
        const named = reducer(state, stepPatched({ kind: 'luminance', patch: { filter: 'F146' } }));
        const unmixed = drawnRecipe(named.current, [mix[0], mix[2]]);
        expect(stepOf(unmixed, 'luminance')).toMatchObject({ enabled: true, filter: 'F213' });
        expect(stepOf(drawnRecipe(named.current, mix), 'luminance').filter).toBe('F146');
        expect(stepOf(drawnRecipe(named.current, []), 'luminance').enabled).toBe(false);
    });

    it("'mix' is never substituted", () => {
        const state = reducer(undefined, stepEnabled({ kind: 'luminance', on: true }));
        const all = reducer(state, stepPatched({ kind: 'luminance', patch: { filter: 'mix' } }));
        const drawn = stepOf(drawnRecipe(all.current, [mix[0], mix[2]]), 'luminance');
        expect(drawn).toMatchObject({ enabled: true, filter: 'mix' });
    });

    it('returns the stored recipe itself when nothing draws differently', () => {
        const state = reducer(undefined, processingRecipeChosen('spread-hues'));
        expect(drawnRecipe(state.current, mix)).toBe(state.current);
    });
});
