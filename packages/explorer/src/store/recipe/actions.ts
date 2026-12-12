import { createAction } from '@reduxjs/toolkit';
import { recipeSlice } from './recipeSlice';

export const {
    recipeChosen,
    stepPatched,
    stepEnabled,
    stepReset,
    recipeStored,
    recipeDeleted,
    recipeRestored,
    libraryLoaded,
    diskStatusChanged,
} = recipeSlice.actions;

/** Save asks; the persistence saga bakes the mix's picks into `current` and answers with recipeStored. */
export const recipeSaved = createAction('recipe/recipeSaved');
export const recipeSavedAs = createAction<string>('recipe/recipeSavedAs');
