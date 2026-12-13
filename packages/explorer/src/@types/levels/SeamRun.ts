import type { LevelImage } from '@roman-explorer/data/@types/levels/LevelImage';
import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';

/**
 * What the seam solve has seen of the current plan: each coadd's manifest and edges file.
 * Both are keyed by fileSetName; coadds the plan drops are forgotten.
 * A coadd's manifest always arrives before its edges, so a coadd with edges has its WCS here.
 */
export type SeamRun = {
    manifests: Record<string, LevelManifest>;
    edges: Record<string, LevelImage>;
};
