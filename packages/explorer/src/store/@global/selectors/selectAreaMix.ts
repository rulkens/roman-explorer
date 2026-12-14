import { createSelector } from '@reduxjs/toolkit';
import { mixFor } from '../../../utils/color/mixFor';
import { selectMix } from '../../processingRecipe/selectors/selectMix';
import { selectAreaCoverage } from './selectAreaCoverage';

/** The mix the selected area shows: the processing recipe's less the filters it lacks, empty for no coverage. */
export const selectAreaMix = createSelector([selectAreaCoverage, selectMix], mixFor);
