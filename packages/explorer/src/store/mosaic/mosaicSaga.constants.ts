import { mixChanged } from '../color/actions';
import {
    libraryLoaded,
    recipeChosen,
    recipeStored,
    stepEnabled,
    stepPatched,
    stepReset,
} from '../recipe/actions';
import { selectionChanged, selectionCleared } from '../selection/actions';
import { skycellsMerged, skycellsTooWide } from '../skycells/actions';
import { mosaicRetried, offsetsMeasured, statsMeasured } from './actions';

// Not in mosaic.constants.ts: mosaicSlice imports that file, and this one imports actions.
/** What the mosaic is computed from: the selection, its cache, the area's verdict and the mix's filters (a colour pick leaves the plan as it was). */
export const MOSAIC_WRITERS = [
    selectionChanged.type,
    selectionCleared.type,
    mixChanged.type,
    skycellsMerged.type,
    skycellsTooWide.type,
    mosaicRetried.type,
];

// Only a person's own selection or Retry re-runs an unchanged plan that left tiles failed: not a cache merge,
// nor a colour pick, which must fetch nothing.
export const RETRY_WRITERS: string[] = [selectionChanged.type, mosaicRetried.type];

/** What restyles the mosaic without rebuilding it: every change to the current recipe, the mix and the measured facts. */
export const DISPLAY_WRITERS: string[] = [
    recipeChosen.type,
    stepPatched.type,
    stepEnabled.type,
    stepReset.type,
    recipeStored.type,
    libraryLoaded.type,
    mixChanged.type,
    statsMeasured.type,
    offsetsMeasured.type,
];

/** Float chunks kept on the GPU: 256 × 600² r32float is about 370 MB. */
export const RESIDENT_CHUNK_LIMIT = 256;
/** Progress is put on chunks of this level or coarser only: a fine level is hundreds of arrivals. */
export const COARSE_PROGRESS_LEVEL = 3;

/** Previews fetched and decoded at once: past the browser's connection limit more only queue, while each decode holds ~5 MB. */
export const PREVIEW_CONCURRENCY = 6;
