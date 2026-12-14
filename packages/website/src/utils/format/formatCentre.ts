import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import { CENTRE_DECIMALS, MINUS } from './format.constants';

/** A field centre for reading: `RA 83.87°, Dec −5.41°`. */
export function formatCentre([ra, dec]: Vec2): string {
    const sign = dec < 0 ? MINUS : '';
    return `RA ${ra.toFixed(CENTRE_DECIMALS)}°, Dec ${sign}${Math.abs(dec).toFixed(CENTRE_DECIMALS)}°`;
}
