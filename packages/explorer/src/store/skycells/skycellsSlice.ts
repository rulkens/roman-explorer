import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { FetchTarget } from '../../@types/skycells/FetchTarget';
import type { SkycellsState } from '../../@types/skycells/SkycellsState';
import { selectionChanged, selectionCleared } from '../selection/selectionSlice';

const idle = { status: 'idle', error: null } as const;
const initialState: SkycellsState = {
    view: idle,
    area: idle,
    generation: 0,
    coverageError: null,
};

const skycellsSlice = createSlice({
    name: 'skycells',
    initialState,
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
            if (state[action.payload].status === 'loading') state[action.payload] = idle;
        },
        coverageFailed(state, action: PayloadAction<string>) {
            state.coverageError = action.payload;
        },
    },
    // An area verdict (tooWide, error) belongs to the selection that asked, so a new selection drops it.
    extraReducers: (builder) => {
        builder.addCase(selectionChanged, (state) => {
            state.area = idle;
        });
        builder.addCase(selectionCleared, (state) => {
            state.area = idle;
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
