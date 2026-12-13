import { CORNER_PRECISION, MIN_REGION_NUMBERS, REGION_KEYWORD } from '../../skycells.constants';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

/** Parses a MAST `POLYGON ICRS ra dec ...` region into [ra, dec] degrees rounded to 6 places. */
export function parseSRegion(sRegion: string): Vec2[] | null {
    const parts = sRegion.trim().split(/\s+/);
    if (parts[0] !== REGION_KEYWORD) return null;
    const values = parts.slice(2).map(Number);
    if (values.length < MIN_REGION_NUMBERS || values.length % 2 !== 0 || values.some(Number.isNaN))
        return null;
    const corners: Vec2[] = [];
    for (let i = 0; i < values.length; i += 2) {
        corners.push([
            Math.round(values[i] * CORNER_PRECISION) / CORNER_PRECISION,
            Math.round(values[i + 1] * CORNER_PRECISION) / CORNER_PRECISION,
        ]);
    }
    return corners;
}
