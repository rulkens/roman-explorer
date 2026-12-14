import { describe, expect, it } from 'vitest';
import type { RootState } from '../../src/@types/store/RootState';
import {
    diskStatusChanged,
    libraryLoaded,
    mixChanged,
    processingRecipeChosen,
    stepEnabled,
    stepPatched,
    stepReplaced,
    stepReset,
} from '../../src/store/processingRecipe/actions';
import { PROCESSING_RECIPE_INITIAL_STATE } from '../../src/store/processingRecipe/processingRecipe.constants';
import { processingRecipeSlice } from '../../src/store/processingRecipe/processingRecipeSlice';
import { selectIsModified } from '../../src/store/processingRecipe/selectors/selectIsModified';
import type { FilterCoverage } from '../../src/@types/selection/FilterCoverage';
import { mixAfterPick } from '../../src/utils/color/mixAfterPick';

const { reducer } = processingRecipeSlice;
const modified = (processingRecipe: ReturnType<typeof reducer>) =>
    selectIsModified({ processingRecipe: processingRecipe } as RootState);

describe('processingRecipe slice', () => {
    it('a step switched off and on keeps the values edited before', () => {
        const curve = [0.1, 0.3, 0.5, 0.8, 1];
        const on = reducer(undefined, stepEnabled({ kind: 'tone', on: true }));
        const edited = reducer(on, stepPatched({ kind: 'tone', patch: { curve } }));
        const off = reducer(edited, stepEnabled({ kind: 'tone', on: false }));
        const back = reducer(off, stepEnabled({ kind: 'tone', on: true }));
        expect(back.current.steps.find((s) => s.kind === 'tone')).toMatchObject({ curve });
    });

    it("stepReset puts back the chosen preset's values and leaves the switch as it is", () => {
        const carina = reducer(undefined, processingRecipeChosen('nasa-carina'));
        const toneOf = (state: ReturnType<typeof reducer>) =>
            state.current.steps.find((s) => s.kind === 'tone');
        const source = toneOf(carina);
        const edited = reducer(carina, stepPatched({ kind: 'tone', patch: { contrast: 1.8 } }));
        const off = reducer(edited, stepEnabled({ kind: 'tone', on: false }));
        expect(toneOf(reducer(off, stepReset('tone')))).toEqual({ ...source, enabled: false });
        expect(toneOf(reducer(edited, stepReset('tone')))).toEqual(source);
    });

    it("a colour mode switch leaves none of the old mode's keys", () => {
        const mast = reducer(undefined, processingRecipeChosen('mast-like'));
        const hues = reducer(mast, stepReplaced({ kind: 'colour', mode: 'hues' }));
        expect(hues.current.steps.find((s) => s.kind === 'colour')).toEqual({
            kind: 'colour',
            mode: 'hues',
            enabled: true,
        });
    });

    it('a fast drag past the paired value lands one step short of it', () => {
        const stretchOf = (state: ReturnType<typeof reducer>) =>
            state.current.steps.find((s) => s.kind === 'stretch');
        const at = reducer(undefined, stepPatched({ kind: 'stretch', patch: { white: 0.5 } }));
        const black = reducer(at, stepPatched({ kind: 'stretch', patch: { black: 0.9 } }));
        expect(stretchOf(black)).toMatchObject({ black: 0.49, white: 0.5 });
        const white = reducer(black, stepPatched({ kind: 'stretch', patch: { white: 0.2 } }));
        expect(stretchOf(white)).toMatchObject({ black: 0.49, white: 0.5 });
        const low = reducer(undefined, stepPatched({ kind: 'normalise', patch: { low: 99 } }));
        const normalise = low.current.steps.find((s) => s.kind === 'normalise');
        expect(normalise).toMatchObject({ low: 99, high: 99.5 });
        const high = reducer(low, stepPatched({ kind: 'normalise', patch: { high: 50 } }));
        expect(high.current.steps.find((s) => s.kind === 'normalise')).toMatchObject({
            high: 99.1,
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

    it("a band pick marks the processing recipe modified; picking the preset's colour back does not", () => {
        // Abell 3128 colours F146 green (C8).
        const abell = reducer(undefined, processingRecipeChosen('nasa-abell-3128'));
        const red = reducer(
            abell,
            mixChanged(mixAfterPick(abell.current.mix!, [], 'F146', [1, 0, 0])),
        );
        expect(modified(red)).toBe(true);
        const back = reducer(
            red,
            mixChanged(mixAfterPick(red.current.mix!, [], 'F146', [0, 1, 0])),
        );
        expect(modified(back)).toBe(false);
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
