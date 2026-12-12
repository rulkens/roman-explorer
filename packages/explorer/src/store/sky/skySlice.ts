import { createAction, createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { SkyState } from '../../@types/sky/SkyState';

const initialState: SkyState = { ready: false, hovered: null };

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
    },
});

/** The view stopped moving and its skycells are fetched (or the fetch was not needed); no reducer reads it. */
export const viewSettled = createAction('sky/viewSettled');

export const { skyReady, hoverChanged } = skySlice.actions;
export default skySlice.reducer;
