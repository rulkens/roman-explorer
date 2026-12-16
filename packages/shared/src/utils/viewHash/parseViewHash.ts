import type { ViewLink } from '../../@types/sky/ViewLink';
import { normalizeRotation } from './normalizeRotation';
import {
    MAX_LINK_FOV_DEG,
    MIN_LINK_FOV_DEG,
    VIEW_HASH_REQUIRED_KEYS,
    VIEW_HASH_ROTATION_KEY,
} from './viewHash.constants';

/** Reads `#ra=141.18&dec=26.75&fov=0.5[&rot=-51.5]`; null unless ra, dec and fov are numbers in range and any rot is a number. */
export function parseViewHash(hash: string): ViewLink | null {
    const params = new URLSearchParams(hash.replace(/^#/, ''));
    const [ra, dec, fovDeg] = VIEW_HASH_REQUIRED_KEYS.map((key) => {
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
    const rawRot = params.get(VIEW_HASH_ROTATION_KEY);
    const rot = rawRot === null ? 0 : rawRot.trim() === '' ? NaN : Number(rawRot);
    return valid && Number.isFinite(rot)
        ? { center: [ra, dec], fovDeg, rotationDeg: normalizeRotation(rot) }
        : null;
}
