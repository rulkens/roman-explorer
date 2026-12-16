import type { FetchStatus } from '../../@types/skycells/FetchStatus';
import type { RootState } from '../../@types/store/RootState';
import type { SkycellsState } from '../../@types/store/slices/SkycellsState';

export function selectSkycells({ skycells }: RootState): SkycellsState {
    return skycells;
}

export function selectViewStatus({ skycells }: RootState): FetchStatus {
    return skycells.view.status;
}

export function selectAreaStatus({ skycells }: RootState): FetchStatus {
    return skycells.area.status;
}

/** Bumps on every merge into the skycell cache, which lives outside the store. */
export function selectGeneration({ skycells }: RootState): number {
    return skycells.generation;
}
