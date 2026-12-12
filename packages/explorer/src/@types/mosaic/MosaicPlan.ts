import type { PlannedTile } from './PlannedTile';

/** What a selection needs fetched: the tiles to build, or a cap when there are too many. */
export type MosaicPlan =
    { status: 'capped'; count: number } | { status: 'ok'; tiles: PlannedTile[] };
