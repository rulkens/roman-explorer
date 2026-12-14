import type { MosaicPlan } from './MosaicPlan';

/**
 * A mosaic plan under the cap, carrying the tiles to draw: what `toScene`, `watchedBuilds` and
 * `streamLevelsSaga` take once a capped plan is ruled out.
 */
export type OkMosaicPlan = Extract<MosaicPlan, { status: 'ok' }>;
