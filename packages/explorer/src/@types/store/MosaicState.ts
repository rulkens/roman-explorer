import type { Histogram } from '@roman-explorer/data/@types/levels/Histogram';
import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { MosaicProgress } from '../mosaic/MosaicProgress';
import type { GpuStatus } from '../overlay/GpuStatus';

/**
 * The mosaic slice: how far the selection's mosaic has got, and what the session has measured.
 * Progress, status and `offsets` belong to the current selection.
 * `stats`, `pooled` and `gpu` belong to the session, so a new box keeps them.
 * `pooled` lists the fileSetNames already merged into `stats` and only grows.
 * `offsets` are MJy/sr by fileSetName.
 */
export type MosaicState = MosaicProgress & {
    status: 'idle' | 'capped' | 'previewsOnly' | 'loading' | 'ready';
    gpu: GpuStatus;
    stats: Record<FilterId, Histogram>;
    pooled: string[];
    offsets: Record<string, number>;
};
