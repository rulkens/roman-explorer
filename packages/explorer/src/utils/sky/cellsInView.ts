import { DEG } from '@roman-explorer/data/skycells.constants';
import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import { toUnitVector } from '@roman-explorer/data/geometry/toUnitVector';
import { OUTLINE_VIEW_MARGIN_DEG } from './sky.constants';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

/** The skycells whose first corner lies within `radius` (plus a margin) of `centre`; both degrees. */
export function cellsInView(skycells: Skycell[], centre: Vec2, radius: number): Skycell[] {
    const c = toUnitVector(centre[0], centre[1]);
    const minCos = Math.cos((radius + OUTLINE_VIEW_MARGIN_DEG) * DEG);
    return skycells.filter((cell) => {
        const v = toUnitVector(cell.corners[0][0], cell.corners[0][1]);
        return v[0] * c[0] + v[1] * c[1] + v[2] * c[2] >= minCos;
    });
}
