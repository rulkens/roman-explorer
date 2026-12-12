import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { SceneCoadd } from './SceneCoadd';

/** `corners` are the full 5000 px cell, from the index. */
export type SceneCell = { name: string; corners: Vec2[]; coadds: SceneCoadd[] };
