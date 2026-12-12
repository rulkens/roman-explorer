import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { Selection } from '../../@types/selection/Selection';
import type { SelectionState } from '../../@types/selection/SelectionState';

const initialState: SelectionState = { current: { kind: 'none' }, armed: false };

const selectionSlice = createSlice({
    name: 'selection',
    initialState,
    reducers: {
        selectionChanged(state, action: PayloadAction<Selection>) {
            state.current = action.payload;
            state.armed = false;
        },
        selectionCleared(state) {
            state.current = { kind: 'none' };
            state.armed = false;
        },
        selectToolToggled(state) {
            state.armed = !state.armed;
        },
    },
});

export const { selectionChanged, selectionCleared, selectToolToggled } = selectionSlice.actions;
export default selectionSlice.reducer;
