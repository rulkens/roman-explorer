import { describe, expect, it } from 'vitest';
import type { RootState } from '../../src/@types/store/RootState';
import { STEP_REGISTRY } from '../../src/recipes/recipes.constants';
import { mixChanged } from '../../src/store/color/actions';
import { colorSlice } from '../../src/store/color/colorSlice';
import {
    diskStatusChanged,
    libraryLoaded,
    recipeChosen,
    stepEnabled,
    stepPatched,
    stepReset,
} from '../../src/store/recipe/actions';
import { RECIPE_INITIAL_STATE } from '../../src/store/recipe/recipe.constants';
import { recipeSlice } from '../../src/store/recipe/recipeSlice';
import { selectIsModified } from '../../src/store/recipe/selectors';

const { reducer } = recipeSlice;
const kinds = (state: ReturnType<typeof reducer>) => state.current.steps.map((s) => s.kind);

describe('recipe slice', () => {
    it('stepEnabled off removes an optional step; on restores its default in order', () => {
        const off = reducer(undefined, stepEnabled({ kind: 'background', on: false }));
        expect(kinds(off)).not.toContain('background');
        const on = reducer(off, stepEnabled({ kind: 'background', on: true }));
        expect(kinds(on)[0]).toBe('background');
        expect(on.current.steps[0]).toEqual(STEP_REGISTRY.background.defaults);
    });

    it('stepReset returns the registry default', () => {
        const patched = reducer(
            undefined,
            stepPatched({ kind: 'stretch', patch: { softness: 0.3, curve: 'log' } }),
        );
        const reset = reducer(patched, stepReset('stretch'));
        expect(reset.current.steps.find((s) => s.kind === 'stretch')).toEqual(
            STEP_REGISTRY.stretch.defaults,
        );
    });

    it('a patch that puts black at or above white is ignored, so the recipe still parses', () => {
        const at = reducer(undefined, stepPatched({ kind: 'stretch', patch: { white: 0.5 } }));
        const crossed = reducer(at, stepPatched({ kind: 'stretch', patch: { black: 0.5 } }));
        expect(crossed.current).toEqual(at.current);
        const below = reducer(at, stepPatched({ kind: 'stretch', patch: { black: 0.4 } }));
        expect(below.current.steps.find((s) => s.kind === 'stretch')).toMatchObject({
            black: 0.4,
            white: 0.5,
        });
    });

    it('a stored current loads only if nothing changed the current before the library did', () => {
        const stored = { ...RECIPE_INITIAL_STATE.current, name: 'Stored' };
        const library = { saved: {}, current: stored, issues: [] };
        expect(reducer(undefined, libraryLoaded(library)).current.name).toBe('Stored');
        const edited = reducer(undefined, stepPatched({ kind: 'stretch', patch: { white: 0.5 } }));
        const loaded = reducer(edited, libraryLoaded(library));
        expect(loaded.current).toEqual(edited.current);
    });

    it('a required step cannot be disabled', () => {
        const initial = reducer(undefined, { type: '@@init' });
        expect(reducer(initial, stepEnabled({ kind: 'stretch', on: false }))).toEqual(initial);
    });

    it('a patch walked back to its source value is not modified', () => {
        const modified = (recipe: ReturnType<typeof reducer>) =>
            selectIsModified({ recipe } as RootState);
        const there = reducer(undefined, stepPatched({ kind: 'display', patch: { opacity: 0.4 } }));
        expect(modified(there)).toBe(true);
        const back = reducer(there, stepPatched({ kind: 'display', patch: { opacity: 0.8 } }));
        expect(modified(back)).toBe(false);
    });

    it("choosing another recipe clears the last save's outcome", () => {
        const failed = reducer(undefined, diskStatusChanged({ status: 'failed', reason: 'no' }));
        const chosen = reducer(failed, recipeChosen('fixed-hues'));
        expect([chosen.disk, chosen.diskReason]).toEqual(['unknown', null]);
    });
});

describe('the mix on a new recipe', () => {
    it('choosing a recipe drops the colour picks and keeps the filters', () => {
        const picked = colorSlice.reducer(
            undefined,
            mixChanged([{ filter: 'F106', color: [1, 0, 0] }, { filter: 'F158' }]),
        );
        const chosen = colorSlice.reducer(picked, recipeChosen('fixed-hues'));
        expect(chosen.mix).toEqual([{ filter: 'F106' }, { filter: 'F158' }]);
        expect(colorSlice.reducer(undefined, recipeChosen('fixed-hues')).mix).toBeNull();
    });
});
