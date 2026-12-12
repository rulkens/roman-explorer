import { DEG } from '@roman-explorer/data/skycells.constants';
import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import type { SkyPolygon } from '../../@types/sky/SkyPolygon';
import { makeTangentProjector } from '@roman-explorer/data/geometry/makeTangentProjector';
import { polygonCircle } from './polygonCircle';
import { polygonsOverlap } from './polygonsOverlap';
import { CAP_MARGIN_DEG } from './selection.constants';
import { toUnitVector } from '@roman-explorer/data/geometry/toUnitVector';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

/**
 * Skycells whose outline overlaps the polygon. Works in a tangent plane centred on the polygon, so
 * RA wrap and high declination need no special case. A polygon reaching more than MAX_RADIUS_DEG
 * from its centre is too large for that plane and selects nothing.
 */
export function selectSkycellsInPolygon(skycells: Skycell[], polygon: SkyPolygon): Skycell[] {
    if (polygon.length < 3) return [];
    const circle = polygonCircle(polygon);
    if (!circle) return [];
    const centre = toUnitVector(...circle.centre);
    const radiusDeg = circle.radius;

    const project = makeTangentProjector(centre);
    const flat = polygon.map(([ra, dec]) => project(toUnitVector(ra, dec)));
    if (flat.some((p) => p === null)) return [];
    const polyFlat = flat as Vec2[];

    const capCos = Math.cos(radiusDeg + CAP_MARGIN_DEG * DEG);

    return skycells.filter((cell) => {
        const [ra, dec] = cell.corners[0];
        const v = toUnitVector(ra, dec);
        if (v[0] * centre[0] + v[1] * centre[1] + v[2] * centre[2] < capCos) return false;
        const cellFlat = cell.corners.map(([r, d]) => project(toUnitVector(r, d)));
        if (cellFlat.some((p) => p === null)) return false;
        return polygonsOverlap(polyFlat, cellFlat as Vec2[]);
    });
}
