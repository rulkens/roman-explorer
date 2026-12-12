import { DEG } from '@roman-explorer/data/skycells.constants';
import type { SkyPolygon } from '../../@types/sky/SkyPolygon';
import { toUnitVector } from '@roman-explorer/data/geometry/toUnitVector';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

/** The circle about the polygon's vertex mean that reaches every vertex: `centre` [ra, dec] and `radius` in degrees; null when the vertices cancel out. */
export function polygonCircle(polygon: SkyPolygon): { centre: Vec2; radius: number } | null {
    const vectors = polygon.map(([ra, dec]) => toUnitVector(ra, dec));
    const sum = vectors.reduce((s, v) => [s[0] + v[0], s[1] + v[1], s[2] + v[2]], [0, 0, 0]);
    const norm = Math.hypot(...sum);
    if (norm < 1e-9) return null;
    const c = sum.map((x) => x / norm);
    const radius = Math.max(
        ...vectors.map(
            (v) => Math.acos(Math.min(1, v[0] * c[0] + v[1] * c[1] + v[2] * c[2])) / DEG,
        ),
    );
    const ra = Math.atan2(c[1], c[0]) / DEG;
    return { centre: [ra < 0 ? ra + 360 : ra, Math.asin(c[2]) / DEG], radius };
}
