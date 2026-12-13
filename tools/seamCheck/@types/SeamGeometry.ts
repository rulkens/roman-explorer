import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { SeamLine } from './SeamLine';

/**
 * The seam check's block of skycells as lines and sky points, from its cells' manifests.
 * `boundaries` are the shared edges between cells; `outer` the edges no neighbour claims.
 * `corner` is where every zoom centres.
 * `regions` are the sky points the level-switch check samples.
 */
export type SeamGeometry = {
    cells: LevelManifest[];
    boundaries: SeamLine[];
    outer: SeamLine[];
    corner: Vec2;
    regions: Vec2[];
};
