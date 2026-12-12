import { createAction } from '@reduxjs/toolkit';
import { mosaicSlice } from './mosaicSlice';

export const {
    mosaicProgress,
    mosaicReady,
    mosaicCapped,
    mosaicPreviewsOnly,
    mosaicCleared,
    statsMeasured,
    offsetsMeasured,
    gpuStatusChanged,
} = mosaicSlice.actions;

/** The person asked to rebuild the tiles that failed. */
export const mosaicRetried = createAction('mosaic/mosaicRetried');
