import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { TanWcs } from '../@types/TanWcs';
import { DEG } from '@roman-explorer/data/skycells.constants';

/** Image px (y down) to [ra, dec] degrees: the CD matrix of FITS CROTA2 with scale [−s, s], then the gnomonic inverse. */
export function tanToSky({ refSky, refPx, scaleDeg, rotationDeg }: TanWcs, px: Vec2): Vec2 {
    const dx = px[0] - refPx[0];
    const dyUp = refPx[1] - px[1];
    const [c, s] = [Math.cos(rotationDeg * DEG), Math.sin(rotationDeg * DEG)];
    // ξ points east, η north.
    const xi = scaleDeg * (-c * dx - s * dyUp) * DEG;
    const eta = scaleDeg * (-s * dx + c * dyUp) * DEG;
    const r = Math.hypot(xi, eta);
    if (r === 0) return refSky;
    const [a0, d0] = [refSky[0] * DEG, refSky[1] * DEG];
    const cc = Math.atan(r);
    const dec = Math.asin(Math.cos(cc) * Math.sin(d0) + (eta * Math.sin(cc) * Math.cos(d0)) / r);
    const ra =
        a0 +
        Math.atan2(
            xi * Math.sin(cc),
            r * Math.cos(d0) * Math.cos(cc) - eta * Math.sin(d0) * Math.sin(cc),
        );
    return [(((ra / DEG) % 360) + 360) % 360, dec / DEG];
}
