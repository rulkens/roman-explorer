import type { Histogram } from '@roman-explorer/data/@types/levels/Histogram';
import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { MosaicProgress } from '../mosaic/MosaicProgress';
import type { GpuStatus } from '../overlay/GpuStatus';

/**
 * The mosaic slice: how far the selection's mosaic has got, and what the session has measured.
 * Progress, status and `offsets` belong to the current selection.
 * `stats`, `sigmas`, `pooled` and `gpu` belong to the session, so a new box keeps them.
 * `pooled` lists the fileSetNames already merged into `stats` and `sigmas` and only grows.
 * `offsets` are MJy/sr by fileSetName.
 * `sigmas` holds each filter's σ pool (poolSigma): per level, the finite σ cells of every pooled coadd.
 */
export type MosaicState = MosaicProgress & {
    status: 'idle' | 'capped' | 'previewsOnly' | 'loading' | 'ready';
    gpu: GpuStatus;
    stats: Record<FilterId, Histogram>;
    sigmas: Record<FilterId, number[][]>;
    pooled: string[];
    offsets: Record<string, number>;
};
