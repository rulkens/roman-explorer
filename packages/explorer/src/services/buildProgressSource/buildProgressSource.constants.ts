import type { BuildPhase } from '@roman-explorer/data/@types/levels/build/BuildPhase';
import {
    LEVELS_ROUTE_PREFIX,
    PROGRESS_QUERY,
    PROGRESS_SEGMENT,
} from '@roman-explorer/data/devServer/levels.constants';

/** The names follow, joined by `PROGRESS_SEPARATOR`; `FILE_SET_PATTERN` names need no escaping. */
export const PROGRESS_URL = `/${LEVELS_ROUTE_PREFIX}/${PROGRESS_SEGMENT}?${PROGRESS_QUERY}=`;
/** A build in one of these has a manifest to fetch, or a failure to report. */
export const SETTLED_PHASES: readonly BuildPhase[] = ['done', 'failed'];
