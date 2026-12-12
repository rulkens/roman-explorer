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
