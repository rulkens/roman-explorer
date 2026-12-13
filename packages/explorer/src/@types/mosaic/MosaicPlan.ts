import type { PlannedTile } from './PlannedTile';

/**
 * What a selection needs fetched for its colour mosaic: the tiles to build, or a cap.
 * 'capped': over MAX_MOSAIC_SKYCELLS skycells, `count` of them; no tile is built.
 * 'ok': one tile per skycell that has a mix filter; the list may be empty.
 */
export type MosaicPlan =
    { status: 'capped'; count: number } | { status: 'ok'; tiles: PlannedTile[] };
