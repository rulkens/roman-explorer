import type { LevelImage } from '@roman-explorer/data/@types/levels/LevelImage';
import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';

/** What the seam solve has seen of the current plan, by fileSetName; coadds the plan drops are forgotten. */
export type SeamRun = {
    manifests: Record<string, LevelManifest>;
    edges: Record<string, LevelImage>;
};
