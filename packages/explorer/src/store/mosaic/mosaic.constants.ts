import type { MosaicState } from '../../@types/store/slices/MosaicState';
import { CLIP_INSPECT_OFF } from '../../utils/mosaic/histogram/histogram.constants';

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
    histogram: null,
    clipInspect: CLIP_INSPECT_OFF,
    clipPreview: null,
    pixelDeg: null,
};
