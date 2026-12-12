import type { FetchStatus } from '../../@types/skycells/FetchStatus';
import type { SkycellsState } from '../../@types/skycells/SkycellsState';

/** What the notice shows: the first error among coverage, view and area, else the view's status (area progress is the panel's). */
export function noticeFor(state: SkycellsState): { status: FetchStatus; error: string | null } {
    const error = state.coverageError ?? state.view.error ?? state.area.error;
    return error ? { status: 'error', error } : { status: state.view.status, error: null };
}
