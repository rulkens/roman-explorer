import { DEG } from '../../skycells.constants';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';

export function toUnitVector(ra: number, dec: number): Vec3 {
    const cosDec = Math.cos(dec * DEG);
    return [cosDec * Math.cos(ra * DEG), cosDec * Math.sin(ra * DEG), Math.sin(dec * DEG)];
}
