import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { MosaicState } from '../../@types/mosaic/MosaicState';

const idle: MosaicState = { status: 'idle', done: 0, total: 0, failed: 0 };

const mosaicSlice = createSlice({
    name: 'mosaic',
    initialState: idle,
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
            return { ...idle, status: 'capped' };
        },
        mosaicCleared(): MosaicState {
            return idle;
        },
    },
});

export const { mosaicProgress, mosaicReady, mosaicCapped, mosaicCleared } = mosaicSlice.actions;
export default mosaicSlice.reducer;
