import type { AreaMessageKind } from '../../@types/selection/AreaMessageKind';
import type { FetchStatus } from '../../@types/skycells/FetchStatus';

/** "Empty" is a verdict only once the fetch is done: while loading or failed, the cache's zero says nothing. */
export function areaMessageKind(status: FetchStatus, skycellCount: number): AreaMessageKind | null {
    if (status === 'loading' || status === 'error' || status === 'tooWide') return status;
    return skycellCount === 0 ? 'empty' : null;
}
