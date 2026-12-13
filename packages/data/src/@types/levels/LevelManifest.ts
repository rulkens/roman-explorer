import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { TanWcs } from './TanWcs';
import type { CoaddRef } from './CoaddRef';
import type { Histogram } from './Histogram';
import type { SigmaGrid } from './SigmaGrid';

/**
 * The index of one coadd's float pyramid; a client reads it before asking for chunks.
 * Sizes are in pixels; `wcs` places the core on the sky.
 * `histogram` is of `HISTOGRAM_LEVEL`; `edgeBin` is the edges file's binning.
 * `sigma` is each level's sky noise.
 * Early v4 manifests also carry an unread `sky`; it parses.
 */
export type LevelManifest = {
    format: 'rx-levels';
    version: 4;
    coadd: CoaddRef;
    filter: FilterId;
    corePx: number;
    chunkPx: number;
    gutterPx: number;
    levels: number;
    wcs: TanWcs;
    histogram: Histogram;
    edgeBin: number;
    sigma: SigmaGrid;
};
