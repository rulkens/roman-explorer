import type { ViewLink } from '../../../@types/sky/ViewLink';
import { MAX_LINK_FOV_DEG, MIN_LINK_FOV_DEG } from '../sky.constants';

/** Reads `#ra=141.18&dec=26.75&fov=0.5`; null unless all three are numbers in range. */
export function parseViewHash(hash: string): ViewLink | null {
    const params = new URLSearchParams(hash.replace(/^#/, ''));
    const [ra, dec, fovDeg] = ['ra', 'dec', 'fov'].map((key) => {
        const raw = params.get(key);
        return raw === null || raw.trim() === '' ? NaN : Number(raw);
    });
    const valid =
        ra >= 0 &&
        ra < 360 &&
        dec >= -90 &&
        dec <= 90 &&
        fovDeg >= MIN_LINK_FOV_DEG &&
        fovDeg <= MAX_LINK_FOV_DEG;
    return valid ? { center: [ra, dec], fovDeg } : null;
}
