import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { FetchTarget } from '../../@types/skycells/FetchTarget';
import { SKYCELLS_IDLE_FETCH, SKYCELLS_INITIAL_STATE } from './skycells.constants';
import { selectionChanged, selectionCleared } from '../selection/selectionSlice';

const skycellsSlice = createSlice({
    name: 'skycells',
    initialState: SKYCELLS_INITIAL_STATE,
    reducers: {
        skycellsRequested(state, action: PayloadAction<FetchTarget>) {
            state[action.payload] = { status: 'loading', error: null };
        },
        /** The cache already held everything asked for. */
        skycellsCached(state, action: PayloadAction<FetchTarget>) {
            state[action.payload] = { status: 'ready', error: null };
        },
        skycellsMerged(state, action: PayloadAction<FetchTarget>) {
            state[action.payload] = { status: 'ready', error: null };
            state.generation += 1;
        },
        skycellsTooWide(state, action: PayloadAction<FetchTarget>) {
            state[action.payload] = { status: 'tooWide', error: null };
        },
        skycellsFailed(state, action: PayloadAction<{ target: FetchTarget; message: string }>) {
            state[action.payload.target] = { status: 'error', error: action.payload.message };
        },
        /** A superseded fetch ends its loading state; any other state stands. */
        skycellsCancelled(state, action: PayloadAction<FetchTarget>) {
            if (state[action.payload].status === 'loading')
                state[action.payload] = SKYCELLS_IDLE_FETCH;
        },
        coverageFailed(state, action: PayloadAction<string>) {
            state.coverageError = action.payload;
        },
    },
    // An area verdict (tooWide, error) belongs to the selection that asked, so a new selection drops it.
    extraReducers: (builder) => {
        builder.addCase(selectionChanged, (state) => {
            state.area = SKYCELLS_IDLE_FETCH;
        });
        builder.addCase(selectionCleared, (state) => {
            state.area = SKYCELLS_IDLE_FETCH;
        });
    },
});

export const {
    skycellsRequested,
    skycellsCached,
    skycellsMerged,
    skycellsTooWide,
    skycellsFailed,
    skycellsCancelled,
    coverageFailed,
} = skycellsSlice.actions;
export default skycellsSlice.reducer;
