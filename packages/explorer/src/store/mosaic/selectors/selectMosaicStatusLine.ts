import { createSelector } from '@reduxjs/toolkit';
import { shallowEqual } from 'react-redux';
import { selectMosaic } from './selectMosaic';

/** The status line's fields; the same object back until one changes, so the histogram's 4 readings a second skip it. */
export const selectMosaicStatusLine = createSelector(
    [selectMosaic],
    ({ status, done, total, failed, gpu }) => ({
        status,
        done,
        total,
        failed,
        gpu,
    }),
    { memoizeOptions: { resultEqualityCheck: shallowEqual } },
);
