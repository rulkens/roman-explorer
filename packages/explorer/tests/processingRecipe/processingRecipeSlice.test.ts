import { describe, expect, it } from 'vitest';
import type { RootState } from '../../src/@types/store/RootState';
import { STEP_REGISTRY } from '../../src/processingRecipes/processingRecipes.constants';
import {
    diskStatusChanged,
    libraryLoaded,
    mixChanged,
    processingRecipeChosen,
    stepEnabled,
    stepPatched,
    stepReset,
} from '../../src/store/processingRecipe/actions';
import { PROCESSING_RECIPE_INITIAL_STATE } from '../../src/store/processingRecipe/processingRecipe.constants';
import { processingRecipeSlice } from '../../src/store/processingRecipe/processingRecipeSlice';
import { selectIsModified } from '../../src/store/processingRecipe/selectors/selectIsModified';
import type { FilterCoverage } from '../../src/@types/selection/FilterCoverage';
import { mixAfterPick } from '../../src/utils/color/mixAfterPick';

const { reducer } = processingRecipeSlice;
const kinds = (state: ReturnType<typeof reducer>) => state.current.steps.map((s) => s.kind);
const modified = (processingRecipe: ReturnType<typeof reducer>) =>
    selectIsModified({ processingRecipe: processingRecipe } as RootState);

describe('processingRecipe slice', () => {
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

    it('a patch that puts black at or above white is ignored, so the processing recipe still parses', () => {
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
        const stored = { ...PROCESSING_RECIPE_INITIAL_STATE.current, name: 'Stored' };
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
        const there = reducer(undefined, stepPatched({ kind: 'display', patch: { opacity: 0.4 } }));
        expect(modified(there)).toBe(true);
        const back = reducer(there, stepPatched({ kind: 'display', patch: { opacity: 0.8 } }));
        expect(modified(back)).toBe(false);
    });

    it("choosing another processing recipe clears the last save's outcome", () => {
        const failed = reducer(undefined, diskStatusChanged({ status: 'failed', reason: 'no' }));
        const chosen = reducer(failed, processingRecipeChosen('fixed-hues'));
        expect([chosen.disk, chosen.diskReason]).toEqual(['unknown', null]);
    });

    it("a band pick marks the processing recipe modified; Auto back to the source's state does not", () => {
        // Abell 3128 holds F146 uncoloured (its luminance filter).
        const abell = reducer(undefined, processingRecipeChosen('nasa-abell-3128'));
        const red = reducer(
            abell,
            mixChanged(mixAfterPick(abell.current.mix!, [], 'F146', [1, 0, 0])),
        );
        expect(modified(red)).toBe(true);
        const auto = reducer(red, mixChanged(mixAfterPick(red.current.mix!, [], 'F146', 'auto')));
        expect(modified(auto)).toBe(false);
    });

    it("a pick on the area's default mix marks the processing recipe modified; Auto again does not", () => {
        const initial = reducer(undefined, { type: '@@init' });
        expect(initial.current.mix).toBeNull();
        const coverage = ['F106', 'F129', 'F158'].map((filter) => ({ filter }) as FilterCoverage);
        const picked = mixAfterPick(null, coverage, 'F158', [1, 0, 0]);
        const red = reducer(initial, mixChanged(picked));
        expect(modified(red)).toBe(true);
        const same = reducer(initial, mixChanged(mixAfterPick(null, coverage, 'F158', 'auto')));
        expect(same.current.mix).toBeNull();
        expect(modified(same)).toBe(false);
    });

    it('Off on a band marks modified; Auto back on it clears modified', () => {
        const initial = reducer(undefined, { type: '@@init' });
        const coverage = ['F106', 'F129', 'F158'].map((filter) => ({ filter }) as FilterCoverage);
        const off = reducer(initial, mixChanged(mixAfterPick(null, coverage, 'F106', 'off')));
        expect(modified(off)).toBe(true);
        const back = reducer(
            off,
            mixChanged(mixAfterPick(off.current.mix, coverage, 'F106', 'auto')),
        );
        expect(back.current.mix).toBeNull();
        expect(modified(back)).toBe(false);
    });
});
