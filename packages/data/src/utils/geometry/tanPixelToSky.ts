import { DEG } from '../../skycells.constants';
import type { TanWcs } from '../../@types/levels/TanWcs';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

/** Gnomonic deprojection of a 0-based core pixel [col, row] to [ra, dec] degrees. */
export function tanPixelToSky({ crval, crpix, cd }: TanWcs, pixel: Vec2): Vec2 {
    const dx = pixel[0] - crpix[0];
    const dy = pixel[1] - crpix[1];
    const xi = (cd[0] * dx + cd[2] * dy) * DEG;
    const eta = (cd[1] * dx + cd[3] * dy) * DEG;
    const dec0 = crval[1] * DEG;
    const denom = Math.cos(dec0) - eta * Math.sin(dec0);
    const ra = crval[0] + Math.atan2(xi, denom) / DEG;
    const dec = Math.atan2(Math.sin(dec0) + eta * Math.cos(dec0), Math.hypot(xi, denom)) / DEG;
    return [ra, dec];
}
