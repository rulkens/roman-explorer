import type { LevelImage } from '@roman-explorer/data/@types/levels/LevelImage';
import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';

/**
 * What measureSaga keeps of the current area: each coadd's manifest and edges file.
 * Both are keyed by fileSetName; coadds outside the area are dropped.
 * The manifests feed the pools and the seam WCS.
 * A coadd's manifest always arrives before its edges, so a coadd with edges has its WCS here.
 */
export type MeasureRun = {
    manifests: Record<string, LevelManifest>;
    edges: Record<string, LevelImage>;
};
