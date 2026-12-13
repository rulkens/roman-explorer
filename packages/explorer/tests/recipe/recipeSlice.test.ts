import { describe, expect, it } from 'vitest';
import type { RootState } from '../../src/@types/store/RootState';
import { STEP_REGISTRY } from '../../src/recipes/recipes.constants';
import {
    diskStatusChanged,
    mixChanged,
    recipeChosen,
    stepEnabled,
    stepPatched,
    stepReset,
} from '../../src/store/recipe/actions';
import { recipeSlice } from '../../src/store/recipe/recipeSlice';
import { selectIsModified } from '../../src/store/recipe/selectors/selectIsModified';
import { mixAfterPick } from '../../src/utils/color/mixAfterPick';

const { reducer } = recipeSlice;
const kinds = (state: ReturnType<typeof reducer>) => state.current.steps.map((s) => s.kind);
const modified = (recipe: ReturnType<typeof reducer>) => selectIsModified({ recipe } as RootState);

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

    it('a required step cannot be disabled', () => {
        const initial = reducer(undefined, { type: '@@init' });
        expect(reducer(initial, stepEnabled({ kind: 'stretch', on: false }))).toEqual(initial);
    });

    it('a patch walked back to its source value is not modified', () => {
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

    it("a band pick marks the recipe modified; Auto back to the source's state does not", () => {
        // Abell 3128 holds F146 uncoloured (its luminance filter).
        const abell = reducer(undefined, recipeChosen('nasa-abell-3128'));
        const red = reducer(abell, mixChanged(mixAfterPick(abell.current.mix!, 'F146', [1, 0, 0])));
        expect(modified(red)).toBe(true);
        const auto = reducer(red, mixChanged(mixAfterPick(red.current.mix!, 'F146', 'auto')));
        expect(modified(auto)).toBe(false);
    });

    it("a pick on the area's default mix marks the recipe modified", () => {
        const initial = reducer(undefined, { type: '@@init' });
        expect(initial.current.mix).toBeNull();
        const shown = [{ filter: 'F106' }, { filter: 'F129' }, { filter: 'F158' }];
        expect(modified(reducer(initial, mixChanged(mixAfterPick(shown, 'F158', 'auto'))))).toBe(
            true,
        );
    });
});
