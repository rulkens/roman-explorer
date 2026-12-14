import type { MosaicState } from '../../@types/store/MosaicState';

export const MOSAIC_INITIAL_STATE: MosaicState = {
    status: 'idle',
    done: 0,
    total: 0,
    failed: 0,
    gpu: 'pending',
    stats: {},
    sigmas: {},
    offsets: {},
    planes: {},
};
