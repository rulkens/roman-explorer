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
        // A name still watched keeps its entry, so a restarted scene's finished rings do not blink.
        buildsWatched(state, { payload }: PayloadAction<string[]>) {
            const watched = new Set(payload);
            for (const name of Object.keys(state)) if (!watched.has(name)) delete state[name];
            for (const name of payload) state[name] ??= { fileSetName: name, ...IDLE_BUILD };
        },
        // Keys are the watched set: an event for any other coadd is dropped.
        buildArrived(state, { payload }: PayloadAction<CoaddBuild>) {
            if (payload.fileSetName in state) state[payload.fileSetName] = payload;
        },
    },
});
