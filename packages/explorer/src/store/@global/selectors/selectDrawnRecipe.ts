import { createSelector } from '@reduxjs/toolkit';
import { drawnRecipe } from '../../../utils/processingRecipe/drawnRecipe';
import { selectCurrentProcessingRecipe } from '../../processingRecipe/selectors/selectCurrentProcessingRecipe';
import { selectAreaMix } from './selectAreaMix';

/** The current processing recipe as the selected area draws it (drawnRecipe), for containers; sagas call drawnRecipe on their own mix. */
export const selectDrawnRecipe = createSelector(
    [selectCurrentProcessingRecipe, selectAreaMix],
    drawnRecipe,
);
