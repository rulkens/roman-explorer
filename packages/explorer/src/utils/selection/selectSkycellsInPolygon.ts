import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import type { SkyPolygon } from '../../@types/sky/SkyPolygon';
import { makeTangentProjector } from './makeTangentProjector';
import { polygonsOverlap } from './polygonsOverlap';
import { CAP_MARGIN_DEG } from './selection.constants';
import { toUnitVector } from './toUnitVector';

const DEG = Math.PI / 180;

/**
 * Skycells whose outline overlaps the polygon. Works in a tangent plane centred on the polygon, so
 * RA wrap and high declination need no special case. A polygon reaching more than MAX_RADIUS_DEG
 * from its centre is too large for that plane and selects nothing.
 */
export function selectSkycellsInPolygon(skycells: Skycell[], polygon: SkyPolygon): Skycell[] {
    if (polygon.length < 3) return [];
    const vectors = polygon.map(([ra, dec]) => toUnitVector(ra, dec));
    const sum = vectors.reduce<[number, number, number]>(
        (s, v) => [s[0] + v[0], s[1] + v[1], s[2] + v[2]],
        [0, 0, 0],
    );
    const norm = Math.hypot(...sum);
    if (norm < 1e-9) return [];
    const centre: [number, number, number] = [sum[0] / norm, sum[1] / norm, sum[2] / norm];

    const project = makeTangentProjector(centre);
    const flat = vectors.map(project);
    if (flat.some((p) => p === null)) return [];
    const polyFlat = flat as [number, number][];

    const radiusDeg = Math.max(
        ...vectors.map(
            (v) =>
                Math.acos(Math.min(1, v[0] * centre[0] + v[1] * centre[1] + v[2] * centre[2])) /
                DEG,
        ),
    );
    const capCos = Math.cos(radiusDeg + CAP_MARGIN_DEG * DEG);

    return skycells.filter((cell) => {
        const [ra, dec] = cell.corners[0];
        const v = toUnitVector(ra, dec);
        if (v[0] * centre[0] + v[1] * centre[1] + v[2] * centre[2] < capCos) return false;
        const cellFlat = cell.corners.map(([r, d]) => project(toUnitVector(r, d)));
        if (cellFlat.some((p) => p === null)) return false;
        return polygonsOverlap(polyFlat, cellFlat as [number, number][]);
    });
}
