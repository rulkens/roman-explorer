import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import { SEARCH_INITIAL_STATE } from './search.constants';

const searchSlice = createSlice({
    name: 'search',
    initialState: SEARCH_INITIAL_STATE,
    reducers: {
        searchSubmitted(state, _action: PayloadAction<{ name: string }>) {
            state.status = 'searching';
        },
        searchResolved(state) {
            state.status = 'idle';
        },
        searchFailed(state) {
            state.status = 'notFound';
        },
        searchEdited(state) {
            if (state.status === 'notFound') state.status = 'idle';
        },
    },
});

export const { searchSubmitted, searchResolved, searchFailed, searchEdited } = searchSlice.actions;
export default searchSlice.reducer;
