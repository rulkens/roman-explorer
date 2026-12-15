import { createSelector } from '@reduxjs/toolkit';
import { layerColours } from '../../../utils/color/layerColours';
import { stepOf } from '../../../utils/processingRecipe/steps/stepOf';
import { selectAreaMix } from './selectAreaMix';
import { selectDrawnRecipe } from './selectDrawnRecipe';

// The drawn recipe is new after every edit; its colour step keeps its reference across edits to other steps.
const selectDrawnColourStep = createSelector([selectDrawnRecipe], (drawn) =>
    stepOf(drawn, 'colour'),
);

/** Each filter in the area's mix, coloured by the drawn processing recipe's colour step. */
export const selectAreaColours = createSelector(
    [selectDrawnColourStep, selectAreaMix],
    layerColours,
);
