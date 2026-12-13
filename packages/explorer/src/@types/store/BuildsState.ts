import type { CoaddBuild } from '@roman-explorer/data/@types/levels/build/CoaddBuild';

/**
 * The dev server's build of each coadd the current scene watches, by fileSetName.
 * Its keys are the watched set: empty in production, for previews-only, capped and empty scenes.
 */
export type BuildsState = Record<string, CoaddBuild>;
