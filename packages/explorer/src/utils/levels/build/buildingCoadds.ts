import { BUILDING_PHASES } from '@roman-explorer/data/devServer/levels.constants';
import type { BuildsState } from '../../../@types/store/slices/BuildsState';

/** The coadds in `builds` that the dev server is building, queued or running, sorted by name. */
export function buildingCoadds(builds: BuildsState): string[] {
    return Object.values(builds)
        .filter((build) => BUILDING_PHASES.includes(build.phase))
        .map((build) => build.fileSetName)
        .sort();
}
