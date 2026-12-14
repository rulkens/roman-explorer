import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import { DEG } from '@roman-explorer/data/skycells.constants';

/** Position angle (degrees east of north) of `to` seen from `from`, both [ra, dec] degrees. */
export function positionAngle(from: Vec2, to: Vec2): number {
    const [a1, d1, a2, d2] = [from[0], from[1], to[0], to[1]].map((v) => v * DEG);
    const da = a2 - a1;
    return (
        Math.atan2(
            Math.sin(da) * Math.cos(d2),
            Math.cos(d1) * Math.sin(d2) - Math.sin(d1) * Math.cos(d2) * Math.cos(da),
        ) / DEG
    );
}
