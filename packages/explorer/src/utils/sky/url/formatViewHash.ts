import type { ViewLink } from '../../../@types/sky/ViewLink';
import {
    MAX_LINK_FOV_DEG,
    MIN_LINK_FOV_DEG,
    VIEW_HASH_COORD_DECIMALS,
    VIEW_HASH_FOV_SIGNIFICANT_DIGITS,
} from '../sky.constants';

const VIEW_KEYS = new Set(['ra', 'dec', 'fov']);

/** Writes `view` into `hash`, replacing ra/dec/fov and keeping every other param (`#debug`) as it was. */
export function formatViewHash(hash: string, { center, fovDeg }: ViewLink): string {
    const kept = hash
        .replace(/^#/, '')
        .split('&')
        .filter((part) => part !== '' && !VIEW_KEYS.has(part.split('=')[0]));
    // Rounding 359.99996 gives 360, which parseViewHash rejects; wrap it back to 0.
    const ra = Number((((center[0] % 360) + 360) % 360).toFixed(VIEW_HASH_COORD_DECIMALS)) % 360;
    const dec = Number(center[1].toFixed(VIEW_HASH_COORD_DECIMALS));
    const fovClamped = Math.min(MAX_LINK_FOV_DEG, Math.max(MIN_LINK_FOV_DEG, fovDeg));
    const fov = Number(fovClamped.toPrecision(VIEW_HASH_FOV_SIGNIFICANT_DIGITS));
    return `#${[...kept, `ra=${ra}`, `dec=${dec}`, `fov=${fov}`].join('&')}`;
}
