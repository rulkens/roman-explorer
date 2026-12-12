import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { MosaicProgress } from '../../@types/mosaic/MosaicProgress';
import type { MosaicState } from '../../@types/store/MosaicState';
import { MOSAIC_INITIAL_STATE } from './mosaic.constants';

export const mosaicSlice = createSlice({
    name: 'mosaic',
    initialState: MOSAIC_INITIAL_STATE,
    reducers: {
        mosaicProgress(_state, action: PayloadAction<MosaicProgress>): MosaicState {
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
