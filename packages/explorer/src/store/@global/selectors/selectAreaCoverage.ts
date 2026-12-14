import { createSelector } from '@reduxjs/toolkit';
import { coverageByFilter } from '../../../utils/selection/coverageByFilter';
import { selectAreaSkycells } from './selectAreaSkycells';

/** Which filters the selected skycells have, and in how many of them. */
export const selectAreaCoverage = createSelector([selectAreaSkycells], coverageByFilter);
