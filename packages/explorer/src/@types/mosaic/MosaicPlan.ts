import type { PlannedTile } from './PlannedTile';

/**
 * What a selection needs fetched for its colour mosaic: the tiles to build, or a cap.
 * 'capped': over MAX_MOSAIC_SKYCELLS skycells, `count` of them; no tile is built.
 * 'ok': one tile per skycell that has a mix filter; the list may be empty. `finestLevel` is the finest pyramid level
 * the mosaic draws: 0 for up to MAX_FLOAT_SKYCELLS tiles, PREVIEW_FINEST_LEVEL above, so a big selection fetches
 * only the coarse levels.
 */
export type MosaicPlan =
    | { status: 'capped'; count: number }
    | { status: 'ok'; finestLevel: number; tiles: PlannedTile[] };
