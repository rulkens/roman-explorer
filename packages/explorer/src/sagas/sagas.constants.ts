import { channelChosen } from '../store/color/colorSlice';
import { selectionChanged, selectionCleared } from '../store/selection/selectionSlice';
import { viewSettled } from '../store/sky/skySlice';
import {
    skycellsCached,
    skycellsCancelled,
    skycellsFailed,
    skycellsMerged,
    skycellsRequested,
    skycellsTooWide,
} from '../store/skycells/skycellsSlice';

/** Where `npm run build-index` writes the coverage MOC (see MOC in packages/data buildIndex.constants.ts), as Vite serves it. */
export const COVERAGE_URL = '/data/coverage.moc.json';
export const COVERAGE_HINT = 'The coverage map is missing. Run `npm run build-index`.';
export const FAILED_HINT =
    'Set up the index with `npm run build-index`, `npm run migrate` and `npm run seed`, then start the API with `npm run dev:api`.';

/** What the mosaic is computed from: the selection, its cache, the area's verdict and the channel picks. */
export const MOSAIC_WRITERS = [
    selectionChanged.type,
    selectionCleared.type,
    channelChosen.type,
    skycellsMerged.type,
    skycellsTooWide.type,
];

// Only a person's own pick re-runs an unchanged plan that left tiles failed; a cache merge must not.
export const RETRY_WRITERS: string[] = [selectionChanged.type, channelChosen.type];

/** What the highlight is computed from: the selection, the cache it resolves against, the area's verdict. */
export const HIGHLIGHT_WRITERS = [
    selectionChanged.type,
    selectionCleared.type,
    skycellsMerged.type,
    skycellsTooWide.type,
];

/** What the drawn outlines are computed from: the cache and the view. */
export const OUTLINE_WRITERS = [skycellsMerged.type, viewSettled.type];

/** What the coverage fade is computed from besides the view: the view fetch's status. */
export const COVERAGE_OPACITY_WRITERS = [
    skycellsRequested.type,
    skycellsCached.type,
    skycellsMerged.type,
    skycellsTooWide.type,
    skycellsFailed.type,
    skycellsCancelled.type,
];
