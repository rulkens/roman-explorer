import { createSelector } from '@reduxjs/toolkit';
import { layerColours } from '../../../utils/color/layerColours';
import { luminanceFilter } from '../../../utils/processingRecipe/luminanceFilter';
import { stepOf } from '../../../utils/processingRecipe/steps/stepOf';
import { selectAreaMix } from './selectAreaMix';
import { selectDrawnRecipe } from './selectDrawnRecipe';

/** Each filter in the area's mix, coloured by the drawn processing recipe's colour step. */
export const selectAreaColours = createSelector([selectDrawnRecipe, selectAreaMix], (drawn, mix) =>
    layerColours(stepOf(drawn, 'colour'), mix, luminanceFilter(drawn)),
);
