import { selectionChanged, selectionCleared } from '../../selection/actions';
import { viewSettled } from '../../sky/actions';
import { skycellsMerged, skycellsTooWide } from '../../skycells/actions';

/** Where `npm run build-index` writes the coverage MOC (see MOC in packages/data buildIndex.constants.ts), as Vite serves it. */
export const COVERAGE_URL = '/data/coverage.moc.json';
export const COVERAGE_HINT = 'The coverage map is missing. Run `npm run build-index`.';

/** What the highlight is computed from: the selection, the cache it resolves against, the area's verdict. */
export const HIGHLIGHT_WRITERS = [
    selectionChanged.type,
    selectionCleared.type,
    skycellsMerged.type,
    skycellsTooWide.type,
];

/** What the drawn outlines are computed from: the cache and the view. */
export const OUTLINE_WRITERS = [skycellsMerged.type, viewSettled.type];
