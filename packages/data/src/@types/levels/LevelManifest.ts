import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { TanWcs } from './TanWcs';
import type { CoaddRef } from './CoaddRef';
import type { Histogram } from './Histogram';
import type { SigmaGrid } from './SigmaGrid';
import type { SkyGrid } from './SkyGrid';

/**
 * What a client needs before asking for chunks; `histogram` is of `HISTOGRAM_LEVEL`, `edgeBin` the edges file's
 * binning, `sigma` each level's sky noise, `sky` the sky level's shape on `HISTOGRAM_LEVEL`.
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
    sky: SkyGrid;
};
