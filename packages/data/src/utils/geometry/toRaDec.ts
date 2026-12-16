import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import { DEG } from '../../skycells.constants';

/** The inverse of toUnitVector: [ra, dec] degrees of a unit vector, RA in [0, 360). */
export function toRaDec([x, y, z]: Vec3): Vec2 {
    const ra = Math.atan2(y, x) / DEG;
    return [(ra + 360) % 360, Math.asin(Math.max(-1, Math.min(1, z))) / DEG];
}
