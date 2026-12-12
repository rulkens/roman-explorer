import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';

export function dot(a: Vec3, b: Vec3): number {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}
