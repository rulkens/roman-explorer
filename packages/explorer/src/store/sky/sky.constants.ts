import type { SkyState } from '../../@types/store/slices/SkyState';

// viewSettled starts true: the adapter reports no view until the first move, and the first view event of a move dispatches viewMoved.
export const SKY_INITIAL_STATE: SkyState = {
    ready: false,
    hovered: null,
    viewSettled: true,
    coverageLoaded: false,
};
