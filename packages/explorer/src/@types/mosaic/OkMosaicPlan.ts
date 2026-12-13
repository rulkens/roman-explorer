import type { MosaicPlan } from './MosaicPlan';

/**
 * A mosaic plan under the cap, carrying the tiles to build.
 * What `buildMosaicSaga` takes; a capped plan never reaches a build.
 */
export type OkMosaicPlan = Extract<MosaicPlan, { status: 'ok' }>;
