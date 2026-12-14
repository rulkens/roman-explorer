import {
    LEVELS_ROUTE_PREFIX,
    PROGRESS_QUERY,
    PROGRESS_SEGMENT,
} from '@roman-explorer/data/devServer/levels.constants';

/** The names follow, joined by `PROGRESS_SEPARATOR`; `FILE_SET_PATTERN` names need no escaping. */
export const PROGRESS_URL = `/${LEVELS_ROUTE_PREFIX}/${PROGRESS_SEGMENT}?${PROGRESS_QUERY}=`;
