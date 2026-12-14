import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { BackgroundPlane } from '../mosaic/BackgroundPlane';
import type { MeasuredPools } from '../mosaic/MeasuredPools';
import type { MosaicProgress } from '../mosaic/MosaicProgress';
import type { GpuStatus } from '../overlay/GpuStatus';

/**
 * The mosaic slice: how far the selection's mosaic has got, and what was measured of it.
 * Progress, status, the pools, `offsets` and `planes` belong to the current selection; `gpu` to the session.
 * The pools hold the selection's skycells' streamed coadds alone (measureBatchSaga, their one writer), so an area
 * with a processing recipe looks the same whatever was selected before.
 * `offsets` are MJy/sr by fileSetName; `planes` each filter's background plane (backgroundPlanes).
 */
export type MosaicState = MosaicProgress &
    MeasuredPools & {
        status: 'idle' | 'capped' | 'loading' | 'ready';
        gpu: GpuStatus;
        offsets: Record<string, number>;
        planes: Record<FilterId, BackgroundPlane>;
    };
