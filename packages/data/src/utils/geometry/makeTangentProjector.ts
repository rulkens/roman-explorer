import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import { MIN_COS } from '../../geometry.constants';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec3, b: Vec3): Vec3 => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
];
const normalise = (v: Vec3): Vec3 => {
    const n = Math.hypot(...v);
    return [v[0] / n, v[1] / n, v[2] / n];
};

/**
 * Gnomonic (xi, eta) about `centre`, in radians: great circles become straight lines, and
 * RA wrap and the poles stop mattering. Returns null more than MAX_RADIUS_DEG from the centre.
 */
export function makeTangentProjector(centre: Vec3): (v: Vec3) => Vec2 | null {
    const east = normalise(
        Math.abs(centre[2]) > 0.999 ? cross([1, 0, 0], centre) : cross([0, 0, 1], centre),
    );
    const north = cross(centre, east);
    return (v) => {
        const cosc = dot(v, centre);
        return cosc > MIN_COS ? [dot(v, east) / cosc, dot(v, north) / cosc] : null;
    };
}
