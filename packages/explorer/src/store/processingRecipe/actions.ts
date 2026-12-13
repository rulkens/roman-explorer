import { createAction } from '@reduxjs/toolkit';
import { processingRecipeSlice } from './processingRecipeSlice';

export const {
    processingRecipeChosen,
    mixChanged,
    stepPatched,
    stepEnabled,
    stepReset,
    stepReplaced,
    processingRecipeStored,
    processingRecipeDeleted,
    processingRecipeRestored,
    libraryLoaded,
    diskStatusChanged,
} = processingRecipeSlice.actions;

/** Save asks; the persistence saga stores `current` and answers with processingRecipeStored. */
export const processingRecipeSaved = createAction('processingRecipe/processingRecipeSaved');
export const processingRecipeSavedAs = createAction<string>(
    'processingRecipe/processingRecipeSavedAs',
);
