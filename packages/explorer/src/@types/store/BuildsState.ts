import type { CoaddBuild } from '@roman-explorer/data/@types/levels/build/CoaddBuild';

/**
 * The dev server's build of each coadd the current scene watches, by fileSetName.
 * Its keys are the watched set: empty in production, for scenes that stream no floats, capped and empty ones.
 */
export type BuildsState = Record<string, CoaddBuild>;
