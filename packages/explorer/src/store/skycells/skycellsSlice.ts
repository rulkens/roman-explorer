import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';

export type SkycellsState = {
    status: 'idle' | 'loading' | 'ready' | 'tooWide' | 'error';
    generation: number;
    error: string | null;
};

const initialState: SkycellsState = { status: 'idle', generation: 0, error: null };

const skycellsSlice = createSlice({
    name: 'skycells',
    initialState,
    reducers: {
        skycellsRequested(state) {
            state.status = 'loading';
            state.error = null;
        },
        skycellsMerged(state, _action: PayloadAction<{ count: number }>) {
            state.status = 'ready';
            state.generation += 1;
        },
        skycellsTooWide(state) {
            state.status = 'tooWide';
        },
        skycellsFailed(state, action: PayloadAction<{ message: string }>) {
            state.status = 'error';
            state.error = action.payload.message;
        },
    },
});

export const { skycellsRequested, skycellsMerged, skycellsTooWide, skycellsFailed } =
    skycellsSlice.actions;
export default skycellsSlice.reducer;
