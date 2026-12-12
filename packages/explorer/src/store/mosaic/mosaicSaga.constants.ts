import { mixChanged, opacityChanged } from '../color/actions';
import { selectionChanged, selectionCleared } from '../selection/actions';
import { skycellsMerged, skycellsTooWide } from '../skycells/actions';

// Not in mosaic.constants.ts: mosaicSlice imports that file, and this one imports actions.
/** What the mosaic is computed from: the selection, its cache, the area's verdict and the colour mix. */
export const MOSAIC_WRITERS = [
    selectionChanged.type,
    selectionCleared.type,
    mixChanged.type,
    skycellsMerged.type,
    skycellsTooWide.type,
];

// Only a person's own pick re-runs an unchanged plan that left tiles failed; a cache merge must not.
export const RETRY_WRITERS: string[] = [selectionChanged.type, mixChanged.type];

/** What restyles the mosaic without rebuilding it; each reaches the sky through selectMosaicDisplay. */
export const DISPLAY_WRITERS: string[] = [opacityChanged.type];
