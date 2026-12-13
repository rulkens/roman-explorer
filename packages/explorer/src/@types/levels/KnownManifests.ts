import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';

/**
 * The manifests fetched so far, by fileSetName, for the coadds still in the scene.
 * It outlives a stream run, so a plan change keeps drawing floats instead of falling back to previews.
 * Wrapped like `ResidentChunks`: a run reassigns the record when it prunes it.
 */
export type KnownManifests = { byFileSet: Record<string, LevelManifest> };
