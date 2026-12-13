import type { RangeReader } from './RangeReader';

/**
 * Options of the dev server's `/levels` plugin: where the cache lives and how MAST is read.
 * Tests swap in a temp cache folder and a fake S3; the dev server uses the defaults.
 */
export type LevelsPluginOptions = { root?: string; reader?: RangeReader };
