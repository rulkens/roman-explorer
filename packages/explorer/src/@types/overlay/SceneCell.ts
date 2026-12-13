import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { SceneCoadd } from './SceneCoadd';

/**
 * One skycell in the overlay's scene, with the coadds (one per filter) drawn inside it.
 * `corners` outline the full 5000 px cell on the sky, from the index.
 */
export type SceneCell = { name: string; corners: Vec2[]; coadds: SceneCoadd[] };
