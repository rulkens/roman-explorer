import { createSlice } from '@reduxjs/toolkit';
import { DEBUG_INITIAL_STATE } from './debug.constants';

const debugSlice = createSlice({
    name: 'debug',
    initialState: DEBUG_INITIAL_STATE,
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
