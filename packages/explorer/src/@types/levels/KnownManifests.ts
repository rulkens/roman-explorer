import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';

/**
 * The manifests fetched so far, by fileSetName, for the coadds of the selected area, filters off included.
 * It outlives a stream run, so a plan change keeps drawing floats instead of waiting for manifests again.
 * Wrapped like `ResidentChunks`: showPlanSaga reassigns the record when it prunes it to the area.
 */
export type KnownManifests = { byFileSet: Record<string, LevelManifest> };
