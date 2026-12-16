import { createSlice } from '@reduxjs/toolkit';
import type { Draft, PayloadAction } from '@reduxjs/toolkit';
import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';
import { pixelScaleDeg } from '@roman-explorer/data/geometry/pixelScaleDeg';
import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { BackgroundPlane } from '../../@types/mosaic/BackgroundPlane';
import type { MeasuredPools } from '../../@types/mosaic/MeasuredPools';
import type { MosaicProgress } from '../../@types/mosaic/MosaicProgress';
import type { GpuStatus } from '../../@types/overlay/GpuStatus';
import type { ClipInspect } from '../../@types/overlay/histogram/ClipInspect';
import type { ClipSide } from '../../@types/overlay/histogram/ClipSide';
import type { OutputHistogram } from '../../@types/overlay/histogram/OutputHistogram';
import type { MosaicState } from '../../@types/store/slices/MosaicState';
import { MOSAIC_INITIAL_STATE } from './mosaic.constants';

// An empty or capped plan restarts progress, offsets, planes and the hovered clip side; its pools are
// measureBatchSaga's to empty, their one writer.
function selectionReset(
    { stats, sigmas, gpu, histogram, clipInspect, pixelDeg }: MosaicState,
    status: MosaicState['status'],
): MosaicState {
    return {
        ...MOSAIC_INITIAL_STATE,
        status,
        stats,
        sigmas,
        gpu,
        histogram,
        clipInspect,
        pixelDeg,
    };
}

export const mosaicSlice = createSlice({
    name: 'mosaic',
    initialState: MOSAIC_INITIAL_STATE,
    reducers: {
        mosaicProgress(state, action: PayloadAction<MosaicProgress>) {
            Object.assign(state, action.payload);
            state.status = 'loading';
        },
        // Progress stays, so a retry can see what failed.
        mosaicReady(state) {
            state.status = 'ready';
        },
        mosaicCapped(state): MosaicState {
            return selectionReset(state, 'capped');
        },
        mosaicCleared(state): MosaicState {
            return selectionReset(state, 'idle');
        },
        statsMeasured(state, action: PayloadAction<MeasuredPools>) {
            state.stats = action.payload.stats;
            state.sigmas = action.payload.sigmas;
        },
        offsetsMeasured(state, action: PayloadAction<Record<string, number>>) {
            state.offsets = action.payload;
        },
        planesMeasured(state, action: PayloadAction<Record<FilterId, BackgroundPlane>>) {
            state.planes = action.payload;
        },
        gpuStatusChanged(state, action: PayloadAction<GpuStatus>) {
            state.gpu = action.payload;
        },
        histogramMeasured(state, action: PayloadAction<OutputHistogram>) {
            state.histogram = action.payload as Draft<OutputHistogram>; // immer's castDraft: readonly arrays in a draft
        },
        clipInspectSet(state, action: PayloadAction<ClipInspect>) {
            state.clipInspect = action.payload;
        },
        clipPreviewSet(state, action: PayloadAction<ClipSide | null>) {
            state.clipPreview = action.payload;
        },
        // The stream hands the manifest on to be measured; the slice keeps only its pixel.
        levelManifestArrived(state, action: PayloadAction<LevelManifest>) {
            state.pixelDeg = pixelScaleDeg(action.payload.wcs.cd);
        },
    },
});
