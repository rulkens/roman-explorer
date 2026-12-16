import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { SnapshotStatus } from '../../@types/store/snapshot/SnapshotStatus';
import { DEBUG_INITIAL_STATE } from './debug.constants';

export const debugSlice = createSlice({
    name: 'debug',
    initialState: DEBUG_INITIAL_STATE,
    reducers: {
        debugToggled(state) {
            state.open = !state.open;
        },
        debugOpened(state) {
            state.open = true;
        },
        snapshotRequested(state) {
            state.snapshot = { kind: 'saving' };
        },
        snapshotStatusChanged(state, action: PayloadAction<SnapshotStatus>) {
            state.snapshot = action.payload;
        },
    },
});
