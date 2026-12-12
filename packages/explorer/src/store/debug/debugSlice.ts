import { createSlice } from '@reduxjs/toolkit';
import type { DebugState } from '../../@types/layers/DebugState';

const initialState: DebugState = { open: false };

const debugSlice = createSlice({
    name: 'debug',
    initialState,
    reducers: {
        debugToggled(state) {
            state.open = !state.open;
        },
    },
});

export const { debugToggled } = debugSlice.actions;
export default debugSlice.reducer;
