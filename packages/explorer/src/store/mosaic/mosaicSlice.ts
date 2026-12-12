import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { MosaicState } from '../../@types/mosaic/MosaicState';
import { MOSAIC_INITIAL_STATE } from './mosaic.constants';

const mosaicSlice = createSlice({
    name: 'mosaic',
    initialState: MOSAIC_INITIAL_STATE,
    reducers: {
        mosaicProgress(
            _state,
            action: PayloadAction<{ done: number; total: number; failed: number }>,
        ): MosaicState {
            return { status: 'loading', ...action.payload };
        },
        mosaicReady(state) {
            state.status = 'ready';
        },
        mosaicCapped(): MosaicState {
            return { ...MOSAIC_INITIAL_STATE, status: 'capped' };
        },
        mosaicCleared(): MosaicState {
            return MOSAIC_INITIAL_STATE;
        },
    },
});

export const { mosaicProgress, mosaicReady, mosaicCapped, mosaicCleared } = mosaicSlice.actions;
export default mosaicSlice.reducer;
