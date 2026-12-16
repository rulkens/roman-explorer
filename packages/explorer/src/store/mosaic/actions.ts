import { createAction } from '@reduxjs/toolkit';
import type { LevelEdges } from '../../@types/levels/LevelEdges';
import { mosaicSlice } from './mosaicSlice';

export const {
    mosaicProgress,
    mosaicReady,
    mosaicCapped,
    mosaicCleared,
    statsMeasured,
    offsetsMeasured,
    planesMeasured,
    gpuStatusChanged,
    histogramMeasured,
    clipInspectSet,
    clipPreviewSet,
    levelManifestArrived,
} = mosaicSlice.actions;

// What the stream hands the measuring saga; no reducer keeps it.
export const levelEdgesArrived = createAction<LevelEdges>('mosaic/levelEdgesArrived');

/** The person asked to rebuild the tiles that failed. */
export const mosaicRetried = createAction('mosaic/mosaicRetried');
