import {
    CURRENT_WRITERS,
    MIX_WRITERS,
} from '../processingRecipe/processingRecipeWriters.constants';
import { selectionChanged, selectionCleared } from '../selection/actions';
import { skycellsMerged, skycellsTooWide } from '../skycells/actions';
import {
    clipInspectSet,
    clipPreviewSet,
    mosaicCapped,
    mosaicCleared,
    mosaicRetried,
    offsetsMeasured,
    planesMeasured,
    statsMeasured,
} from './actions';

// Not in mosaic.constants.ts: mosaicSlice imports that file, and this one imports actions.
/** What the mosaic is computed from: the selection, its cache, the area's verdict and the mix's filters (a colour pick leaves the plan as it was). */
export const MOSAIC_WRITERS = [
    selectionChanged.type,
    selectionCleared.type,
    skycellsMerged.type,
    skycellsTooWide.type,
    mosaicRetried.type,
    ...MIX_WRITERS,
];

// Only a person's own selection or Retry re-runs an unchanged plan that left tiles failed: not a cache merge,
// nor a colour pick, which must fetch nothing.
export const RETRY_WRITERS: string[] = [selectionChanged.type, mosaicRetried.type];

/** What restyles the mosaic without rebuilding it: every change to the current processing recipe (its mix included) and the measured facts. */
export const DISPLAY_WRITERS: string[] = [
    ...CURRENT_WRITERS,
    statsMeasured.type,
    offsetsMeasured.type,
    planesMeasured.type,
];

/** Every action that writes clipInspect or clipPreview: the overlay must hear each. */
export const CLIP_WRITERS: string[] = [
    clipInspectSet.type,
    clipPreviewSet.type,
    mosaicCapped.type,
    mosaicCleared.type,
];

/** Chunks kept on the GPU: 256 × 600² × (2 B r16float values + 1 B r8uint mask) is about 277 MB. */
export const RESIDENT_CHUNK_LIMIT = 256;
/** Progress is put on chunks of this level or coarser only: a fine level is hundreds of arrivals. */
export const COARSE_PROGRESS_LEVEL = 3;
