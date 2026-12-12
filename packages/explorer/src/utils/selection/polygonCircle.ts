import { DEG } from '@roman-explorer/data/skycells.constants';
import type { SkyPolygon } from '../../@types/sky/SkyPolygon';
import { sphericalCap } from '@roman-explorer/data/geometry/sphericalCap';
import type { SkyCircle } from '../../@types/sky/SkyCircle';

/** The polygon's sphericalCap in degrees: `centre` [ra, dec] and `radius`; null when the vertices cancel out. */
export function polygonCircle(polygon: SkyPolygon): SkyCircle | null {
    const cap = sphericalCap(polygon);
    if (!cap) return null;
    const [x, y, z] = cap.centre;
    const ra = Math.atan2(y, x) / DEG;
    return { centre: [ra < 0 ? ra + 360 : ra, Math.asin(z) / DEG], radius: cap.radius / DEG };
}
