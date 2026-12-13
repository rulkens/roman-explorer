import type { MeasuredPools } from '../mosaic/MeasuredPools';
import type { MosaicProgress } from '../mosaic/MosaicProgress';
import type { GpuStatus } from '../overlay/GpuStatus';

/**
 * Progress, status, the pools and `offsets` belong to the current selection: the pools are its skycells' streamed
 * coadds alone (measureBatchSaga), so an area with a recipe looks the same whatever was selected before. `offsets`
 * are MJy/sr by fileSetName.
 */
export type MosaicState = MosaicProgress &
    MeasuredPools & {
        status: 'idle' | 'capped' | 'previewsOnly' | 'loading' | 'ready';
        gpu: GpuStatus;
        offsets: Record<string, number>;
    };
