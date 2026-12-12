import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { Selection } from '../../@types/selection/Selection';
import { SELECTION_INITIAL_STATE } from './selection.constants';

const selectionSlice = createSlice({
    name: 'selection',
    initialState: SELECTION_INITIAL_STATE,
    reducers: {
        selectionChanged(state, action: PayloadAction<Selection>) {
            state.current = action.payload;
        },
        selectionCleared(state) {
            state.current = { kind: 'none' };
        },
    },
});

export const { selectionChanged, selectionCleared } = selectionSlice.actions;
export default selectionSlice.reducer;
