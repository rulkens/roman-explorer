import { createSelector } from '@reduxjs/toolkit';
import { shallowEqual } from 'react-redux';
import type { MeasuredPools } from '../../../@types/mosaic/MeasuredPools';
import { selectMosaic } from './selectMosaic';

/** The pooled measurements; the same object back until a pool changes, so the histogram's readings skip the step editor. */
export const selectMeasuredPools = createSelector(
    [selectMosaic],
    ({ stats, sigmas }): MeasuredPools => ({ stats, sigmas }),
    { memoizeOptions: { resultEqualityCheck: shallowEqual } },
);
