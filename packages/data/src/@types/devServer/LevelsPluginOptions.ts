import type { CoaddRef } from '../levels/CoaddRef';
import type { RangeReader } from './RangeReader';

/**
 * Options of the dev server's `/levels` plugin: where the cache lives, how MAST is read, and how
 * visits are planned. `planVisits` gives each pair coadd's visits as its region's rule plans them
 * (default: the main checkout's inventory). Tests swap in a temp cache folder, a fake S3 and a plan.
 */
export type LevelsPluginOptions = {
    root?: string;
    reader?: RangeReader;
    planVisits?: () => Promise<ReadonlyMap<string, CoaddRef[]>>;
};
