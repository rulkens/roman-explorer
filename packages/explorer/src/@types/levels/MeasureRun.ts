import type { LevelImage } from '@roman-explorer/data/@types/levels/LevelImage';
import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';

/** What measureSaga keeps of the current area, by fileSetName: manifests (pools, seam WCS) and edges files. */
export type MeasureRun = {
    manifests: Record<string, LevelManifest>;
    edges: Record<string, LevelImage>;
};
