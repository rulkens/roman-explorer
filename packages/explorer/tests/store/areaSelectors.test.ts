import { expect, test } from 'vitest';
import type { RootState } from '../../src/@types/store/RootState';
import { selectAreaColours } from '../../src/store/@global/selectors/selectAreaColours';
import { stepPatched } from '../../src/store/processingRecipe/actions';
import { processingRecipeSlice } from '../../src/store/processingRecipe/processingRecipeSlice';
import { SELECTION_INITIAL_STATE } from '../../src/store/selection/selection.constants';
import { SKYCELLS_INITIAL_STATE } from '../../src/store/skycells/skycells.constants';

const { reducer } = processingRecipeSlice;
const root = (processingRecipe: ReturnType<typeof reducer>) =>
    ({
        processingRecipe,
        selection: SELECTION_INITIAL_STATE,
        skycells: SKYCELLS_INITIAL_STATE,
    }) as RootState;

// A slider tick edits one step; a new colours object re-renders every band of the filter chart.
test('an edit to a step other than colour keeps the area colours', () => {
    const before = reducer(undefined, { type: 'init' });
    const after = reducer(before, stepPatched({ kind: 'stretch', patch: { white: 0.9 } }));
    expect(selectAreaColours(root(after))).toBe(selectAreaColours(root(before)));
});
