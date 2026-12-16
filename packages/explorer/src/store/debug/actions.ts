import { debugSlice } from './debugSlice';

export const { debugToggled, debugOpened, snapshotRequested, snapshotStatusChanged } =
    debugSlice.actions;
