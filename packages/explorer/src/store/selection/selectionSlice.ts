import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { Selection } from '../../@types/selection/Selection';
import type { SelectionState } from '../../@types/selection/SelectionState';

const initialState: SelectionState = { current: { kind: 'none' } };

const selectionSlice = createSlice({
    name: 'selection',
    initialState,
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
