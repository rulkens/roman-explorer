import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import { SKY_INITIAL_STATE } from './sky.constants';

const skySlice = createSlice({
    name: 'sky',
    initialState: SKY_INITIAL_STATE,
    reducers: {
        skyReady(state) {
            state.ready = true;
        },
        hoverChanged(state, action: PayloadAction<string | null>) {
            state.hovered = action.payload;
        },
        viewMoved(state) {
            state.viewSettled = false;
        },
        /** The view stopped moving and its skycells are fetched (or the fetch was not needed). */
        viewSettled(state) {
            state.viewSettled = true;
        },
        coverageLoaded(state) {
            state.coverageLoaded = true;
        },
    },
});

export const { skyReady, hoverChanged, viewMoved, viewSettled, coverageLoaded } = skySlice.actions;
export default skySlice.reducer;
