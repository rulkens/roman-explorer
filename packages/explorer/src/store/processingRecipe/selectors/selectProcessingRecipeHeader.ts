import { createSelector } from '@reduxjs/toolkit';
import { shallowEqual } from 'react-redux';
import type { ProcessingRecipeHeader } from '../../../@types/processingRecipe/ProcessingRecipeHeader';
import { selectCurrentProcessingRecipe } from './selectCurrentProcessingRecipe';
import { selectProcessingRecipeState } from './selectProcessingRecipeState';

const selectCurrentHead = createSelector(
    [selectCurrentProcessingRecipe],
    ({ id, name }) => ({ id, name }),
    { memoizeOptions: { resultEqualityCheck: shallowEqual } },
);

/** The slice with `current` cut to its id and name: the same object back across step edits. */
export const selectProcessingRecipeHeader = createSelector(
    [selectProcessingRecipeState, selectCurrentHead],
    ({ saved, disk, diskReason, issues }, current): ProcessingRecipeHeader => ({
        current,
        saved,
        disk,
        diskReason,
        issues,
    }),
    { memoizeOptions: { resultEqualityCheck: shallowEqual } },
);
