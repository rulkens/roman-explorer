import { createSelector } from '@reduxjs/toolkit';
import type { RootState } from '../../@types/store/RootState';
import type { BuildsState } from '../../@types/store/BuildsState';
import { prepStages } from '../../utils/levels/prepStages';

export function selectBuilds({ builds }: RootState): BuildsState {
    return builds;
}

/** One entry per Prepare step, in `BUILD_STAGES` order; null while no coadd is watched. */
export const selectPrepStages = createSelector([selectBuilds], (builds) =>
    prepStages(Object.values(builds)),
);
