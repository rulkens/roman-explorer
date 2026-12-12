import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { SkyState } from '../../@types/sky/SkyState';

// viewSettled starts true: the adapter reports no view until the first move, and the first view event of a move dispatches viewMoved.
const initialState: SkyState = {
    ready: false,
    hovered: null,
    viewSettled: true,
    coverageLoaded: false,
};

const skySlice = createSlice({
    name: 'sky',
    initialState,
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
