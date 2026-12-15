import { createSelector } from '@reduxjs/toolkit';
import type { RootState } from '../../@types/store/RootState';
import type { BuildsState } from '../../@types/store/slices/BuildsState';
import { buildingCoadds } from '../../utils/levels/build/buildingCoadds';
import { prepStages } from '../../utils/levels/prepStages';

export function selectBuilds({ builds }: RootState): BuildsState {
    return builds;
}

/** One entry per Prepare step, in `BUILD_STAGES` order; null while no coadd is watched. */
export const selectPrepStages = createSelector([selectBuilds], (builds) =>
    prepStages(Object.values(builds)),
);

/** The watched coadds the dev server is building, sorted by name. */
export const selectBuildingCoadds = createSelector([selectBuilds], buildingCoadds);
