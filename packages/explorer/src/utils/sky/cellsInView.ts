import { DEG } from '@roman-explorer/data/skycells.constants';
import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import { toUnitVector } from '@roman-explorer/data/geometry/toUnitVector';
import { dot } from '@roman-explorer/data/geometry/dot';
import { OUTLINE_VIEW_MARGIN_DEG } from './sky.constants';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

/** The skycells whose first corner lies within `radius` (plus a margin) of `centre`; both degrees. */
export function cellsInView(skycells: Skycell[], centre: Vec2, radius: number): Skycell[] {
    const c = toUnitVector(...centre);
    const minCos = Math.cos((radius + OUTLINE_VIEW_MARGIN_DEG) * DEG);
    return skycells.filter((cell) => dot(toUnitVector(...cell.corners[0]), c) >= minCos);
}
