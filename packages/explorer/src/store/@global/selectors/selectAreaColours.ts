import { createSelector } from '@reduxjs/toolkit';
import { layerColours } from '../../../utils/color/layerColours';
import { selectColourStep } from '../../processingRecipe/selectors/selectColourStep';
import { selectLuminanceFilter } from '../../processingRecipe/selectors/selectLuminanceFilter';
import { selectAreaMix } from './selectAreaMix';

/** Each filter in the area's mix, coloured by the processing recipe's colour step. */
export const selectAreaColours = createSelector(
    [selectColourStep, selectAreaMix, selectLuminanceFilter],
    layerColours,
);
