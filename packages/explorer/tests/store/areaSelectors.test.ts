import { expect, test } from 'vitest';
import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import type { RootState } from '../../src/@types/store/RootState';
import { mergeSkycells } from '../../src/services/skycellCache/skycellCache';
import { selectAreaColours } from '../../src/store/@global/selectors/selectAreaColours';
import { selectAreaSkycells } from '../../src/store/@global/selectors/selectAreaSkycells';
import { stepPatched } from '../../src/store/processingRecipe/actions';
import { processingRecipeSlice } from '../../src/store/processingRecipe/processingRecipeSlice';
import { SELECTION_INITIAL_STATE } from '../../src/store/selection/selection.constants';
import { SKYCELLS_INITIAL_STATE } from '../../src/store/skycells/skycells.constants';
import { skycellCache } from '../../src/store/store';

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

// Every view fetch merges its skycells into the cache again, as new objects, and bumps the generation.
test('a cache merge that leaves the selected skycells alike keeps their reference', () => {
    const cells = () =>
        ['a', 'b'].map(
            (name) => ({ name, filters: [{ filter: 'F129' }, { filter: 'F158' }] }) as Skycell,
        );
    const at = (generation: number) =>
        ({
            ...root(reducer(undefined, { type: 'init' })),
            selection: { current: { kind: 'skycells', names: ['a', 'b'] } },
            skycells: { ...SKYCELLS_INITIAL_STATE, generation },
        }) as RootState;
    mergeSkycells(skycellCache, cells(), []);
    const before = selectAreaSkycells(at(1));
    mergeSkycells(skycellCache, cells(), []);
    expect(selectAreaSkycells(at(2))).toBe(before);
});
