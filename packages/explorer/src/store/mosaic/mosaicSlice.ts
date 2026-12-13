import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { Histogram } from '@roman-explorer/data/@types/levels/Histogram';
import type { SigmaGrid } from '@roman-explorer/data/@types/levels/SigmaGrid';
import { hasCounts } from '@roman-explorer/data/utils/levels/hasCounts';
import { mergeHistograms } from '@roman-explorer/data/utils/levels/mergeHistograms';
import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { MosaicProgress } from '../../@types/mosaic/MosaicProgress';
import type { GpuStatus } from '../../@types/overlay/GpuStatus';
import type { MosaicState } from '../../@types/store/MosaicState';
import { poolSigma } from '../../utils/levels/poolSigma';
import { MOSAIC_INITIAL_STATE } from './mosaic.constants';

// A new selection restarts progress and offsets; session facts survive it (see MosaicState).
function selectionReset(
    { stats, sigmas, pooled, gpu }: MosaicState,
    status: MosaicState['status'],
): MosaicState {
    return { ...MOSAIC_INITIAL_STATE, status, stats, sigmas, pooled, gpu };
}

export const mosaicSlice = createSlice({
    name: 'mosaic',
    initialState: MOSAIC_INITIAL_STATE,
    reducers: {
        mosaicProgress(state, action: PayloadAction<MosaicProgress>) {
            Object.assign(state, action.payload);
            state.status = 'loading';
        },
        mosaicReady(state) {
            state.status = 'ready';
        },
        mosaicCapped(state): MosaicState {
            return selectionReset(state, 'capped');
        },
        // The end of a previews-only run, like mosaicReady: its progress stays, so a retry can see what failed.
        mosaicPreviewsOnly(state) {
            state.status = 'previewsOnly';
        },
        mosaicCleared(state): MosaicState {
            return selectionReset(state, 'idle');
        },
        // The pooled guard lives here, so a manifest fetched again is never counted twice. An empty histogram is
        // pooled but never stored: every reader of stats takes percentiles of it.
        statsMeasured(
            state,
            action: PayloadAction<{
                fileSetName: string;
                filter: FilterId;
                histogram: Histogram;
                sigma: SigmaGrid;
            }>,
        ) {
            const { fileSetName, filter, histogram, sigma } = action.payload;
            if (state.pooled.includes(fileSetName)) return;
            state.pooled.push(fileSetName);
            state.sigmas[filter] = poolSigma(state.sigmas[filter] ?? [], sigma);
            if (!hasCounts(histogram)) return;
            const pooled = state.stats[filter];
            state.stats[filter] = pooled ? mergeHistograms(pooled, histogram) : histogram;
        },
        offsetsMeasured(state, action: PayloadAction<Record<string, number>>) {
            state.offsets = action.payload;
        },
        gpuStatusChanged(state, action: PayloadAction<GpuStatus>) {
            state.gpu = action.payload;
        },
    },
});
