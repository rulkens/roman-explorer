import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { TanWcs } from './TanWcs';
import type { CoaddRef } from './CoaddRef';
import type { Histogram } from './Histogram';
import type { SigmaGrid } from './SigmaGrid';

/**
 * What a client needs before asking for chunks; `histogram` is of `HISTOGRAM_LEVEL`, `edgeBin` the edges file's
 * binning, `sigma` each level's sky noise. Early v4 manifests also carry a `sky` grid, unread (the sky surface
 * was dropped: its node rejection could not tell sky steps from galaxy light), so it took no version bump.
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
