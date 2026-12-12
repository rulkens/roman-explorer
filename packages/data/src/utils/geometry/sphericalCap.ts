import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import type { SphericalCap } from '../../@types/geometry/SphericalCap';
import { dot } from './dot';
import { toUnitVector } from './toUnitVector';

/**
 * The cap about the mean of the vertices' unit vectors that reaches every vertex ([ra, dec] deg).
 * Averaging vectors, not angles, is what makes RA 0/360 and the poles need no case. Null when the
 * vertices cancel out and there is no mean direction.
 */
export function sphericalCap(vertices: Vec2[]): SphericalCap | null {
    const vectors = vertices.map(([ra, dec]) => toUnitVector(ra, dec));
    const sum = vectors.reduce<Vec3>((s, v) => [s[0] + v[0], s[1] + v[1], s[2] + v[2]], [0, 0, 0]);
    const norm = Math.hypot(...sum);
    if (norm < 1e-9) return null;
    const centre: Vec3 = [sum[0] / norm, sum[1] / norm, sum[2] / norm];
    const radius = Math.max(...vectors.map((v) => Math.acos(Math.min(1, dot(v, centre)))));
    return { centre, radius };
}
