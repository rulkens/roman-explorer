import { SETTLED_BUILD_PHASES } from '@roman-explorer/data/devServer/levels.constants';
import type { BuildsState } from '../../../@types/store/slices/BuildsState';

/** Whether every one of `names` has a build in `builds` that is done or failed; true for none. */
export function buildsSettled(builds: BuildsState, names: readonly string[]): boolean {
    return names.every((name) => SETTLED_BUILD_PHASES.includes(builds[name]?.phase));
}
