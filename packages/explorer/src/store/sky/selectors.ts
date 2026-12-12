import type { RootState } from '../../@types/store/RootState';

/** Everything the page has to show is drawn; derived, so nothing mirrors it. */
export function selectSettled({ sky }: RootState): boolean {
    return sky.ready && sky.viewSettled && sky.coverageLoaded;
}

export function selectViewSettled({ sky }: RootState): boolean {
    return sky.viewSettled;
}

export function selectHovered({ sky }: RootState): string | null {
    return sky.hovered;
}
