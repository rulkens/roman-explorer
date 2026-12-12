import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { SeamLine } from './SeamLine';

/** The block's lines from its cells' manifests: shared boundaries, the outer edges, and the sky points the views centre on. */
export type SeamGeometry = {
    cells: LevelManifest[];
    boundaries: SeamLine[];
    outer: SeamLine[];
    corner: Vec2;
    regions: Vec2[];
};
