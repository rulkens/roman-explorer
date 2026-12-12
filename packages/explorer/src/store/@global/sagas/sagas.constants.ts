import { channelChosen } from '../../color/actions';
import { selectionChanged, selectionCleared } from '../../selection/actions';
import { viewSettled } from '../../sky/actions';
import { skycellsMerged, skycellsTooWide } from '../../skycells/actions';

/** Where `npm run build-index` writes the coverage MOC (see MOC in packages/data buildIndex.constants.ts), as Vite serves it. */
export const COVERAGE_URL = '/data/coverage.moc.json';
export const COVERAGE_HINT = 'The coverage map is missing. Run `npm run build-index`.';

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
