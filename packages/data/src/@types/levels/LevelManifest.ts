import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { TanWcs } from './TanWcs';
import type { CoaddRef } from './CoaddRef';
import type { Histogram } from './Histogram';

/** What a client needs before asking for chunks; `histogram` is of `HISTOGRAM_LEVEL`, `edgeBin` the edges file's binning. */
export type LevelManifest = {
    format: 'rx-levels';
    version: 1;
    coadd: CoaddRef;
    filter: FilterId;
    corePx: number;
    chunkPx: number;
    gutterPx: number;
    levels: number;
    wcs: TanWcs;
    histogram: Histogram;
    edgeBin: number;
};
