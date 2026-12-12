import { createSlice } from '@reduxjs/toolkit';
import type { DebugState } from '../../@types/layers/DebugState';

const initialState: DebugState = { open: true };

const debugSlice = createSlice({
    name: 'debug',
    initialState,
    reducers: {
        debugToggled(state) {
            state.open = !state.open;
        },
        debugOpened(state) {
            state.open = true;
        },
    },
});

export const { debugToggled, debugOpened } = debugSlice.actions;
export default debugSlice.reducer;
