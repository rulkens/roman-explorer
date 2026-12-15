import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import type { PlannedTile } from './PlannedTile';

/**
 * What a selection needs fetched for its colour mosaic: the tiles to build, or a cap.
 * 'capped': over MAX_MOSAIC_SKYCELLS skycells, `count` of them; no tile is built.
 * 'ok': one tile per skycell that has a mix filter, every mix pair a layer; the list may be empty.
 * `coldBuildLevel`: how deep a coadd with no levels yet builds behind its manifest, 0 for up to MAX_FULL_RES_TILES
 * tiles, PREVIEW_FINEST_LEVEL above. The view alone picks the level drawn; a finer chunk asked for builds the rest.
 * `toBuild` names the coadds the scene may have to build, deduped, in tile order: at cold build level 0 every one,
 * where the server alone knows what it holds; above, those the seed has not previewed. `striped` lists the skycells
 * with no previewed pair, hatched as "not here yet" until a manifest of theirs lands (`pendingStripes`); at or below
 * MAX_FULL_RES_TILES it is empty.
 */
export type MosaicPlan =
    | { status: 'capped'; count: number }
    | {
          status: 'ok';
          coldBuildLevel: number;
          tiles: PlannedTile[];
          striped: Skycell[];
          toBuild: string[];
      };
