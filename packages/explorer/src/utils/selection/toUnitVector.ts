import type { Vec3 } from '../../@types/sky/Vec3';

const DEG = Math.PI / 180;

export function toUnitVector(ra: number, dec: number): Vec3 {
    const cosDec = Math.cos(dec * DEG);
    return [cosDec * Math.cos(ra * DEG), cosDec * Math.sin(ra * DEG), Math.sin(dec * DEG)];
}
