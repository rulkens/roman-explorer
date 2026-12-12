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
/** What the mosaic is computed from: the selection, its cache, the area's verdict and the colour mix. */
export const MOSAIC_WRITERS = [
    selectionChanged.type,
    selectionCleared.type,
    mixChanged.type,
    skycellsMerged.type,
    skycellsTooWide.type,
    mosaicRetried.type,
];

// Only a person's own pick or Retry re-runs an unchanged plan that left tiles failed; a cache merge must not.
export const RETRY_WRITERS: string[] = [selectionChanged.type, mixChanged.type, mosaicRetried.type];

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
