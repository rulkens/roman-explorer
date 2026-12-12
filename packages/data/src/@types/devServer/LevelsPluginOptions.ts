import type { RangeReader } from './RangeReader';

/** Tests swap in a temp cache folder and a fake S3; the dev server uses the defaults. */
export type LevelsPluginOptions = { root?: string; reader?: RangeReader };
