import { createSelector } from '@reduxjs/toolkit';
import { sameValue } from '../../../utils/processingRecipe/sameValue';
import { resolveSelection } from '../../../utils/selection/resolveSelection';
import { selectCurrentSelection } from '../../selection/selectors';
import { selectAreaStatus, selectGeneration } from '../../skycells/selectors';
import { skycellCache } from '../../store';

/**
 * The selected skycells, resolved against the cache, which lives outside the store: the
 * generation is an input only so the memo recomputes after each merge into it. A merge refetches
 * cells as new objects, so an equal result keeps its reference and the area panel skips the merge.
 * Memoized once for every container (sagas resolve through `currentSkycellsSaga` instead).
 */
export const selectAreaSkycells = createSelector(
    [selectCurrentSelection, selectAreaStatus, selectGeneration],
    (selection, areaStatus) => resolveSelection(selection, skycellCache, areaStatus === 'tooWide'),
    { memoizeOptions: { resultEqualityCheck: sameValue } },
);
