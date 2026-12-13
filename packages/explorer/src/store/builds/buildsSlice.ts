import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { CoaddBuild } from '@roman-explorer/data/@types/levels/build/CoaddBuild';
import { IDLE_BUILD } from '@roman-explorer/data/devServer/levels.constants';
import { BUILDS_INITIAL_STATE } from './builds.constants';

/** Facts from the dev server, written only by followBuildsSaga; entries arrive whole, so they replace. */
export const buildsSlice = createSlice({
    name: 'builds',
    initialState: BUILDS_INITIAL_STATE,
    reducers: {
        buildsWatched(_state, { payload }: PayloadAction<string[]>) {
            return Object.fromEntries(
                payload.map((fileSetName) => [fileSetName, { fileSetName, ...IDLE_BUILD }]),
            );
        },
        // A late event from the scene before must not join the current one's sums.
        buildArrived(state, { payload }: PayloadAction<CoaddBuild>) {
            if (payload.fileSetName in state) state[payload.fileSetName] = payload;
        },
    },
});
