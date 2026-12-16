import { DEG } from '@roman-explorer/data/skycells.constants';
import type { Mat3 } from '@roman-explorer/shared/@types/math/Mat3';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

/**
 * Sky unit vector to view space, in f64 (an f32 trig of the centre costs ~0.02 px at fov 0.5 deg): centre -> +x,
 * east -> +y, north -> +z, then Aladin's roll about +x. The roll acts on the sphere before projecting; a 2D
 * screen rotation after the projection is 15 px off at fov 60 deg. Rows are the basis vectors, stored column-major.
 */
export function viewBasis([ra, dec]: Vec2, rotationDeg: number): Mat3 {
    const [ca, sa, cd, sd] = [
        Math.cos(ra * DEG),
        Math.sin(ra * DEG),
        Math.cos(dec * DEG),
        Math.sin(dec * DEG),
    ];
    const [c, s] = [Math.cos(rotationDeg * DEG), Math.sin(rotationDeg * DEG)];
    const r0 = [ca * cd, sa * cd, sd];
    const r1 = [-sa, ca, 0];
    const r2 = [-ca * sd, -sa * sd, cd];
    const m1 = r1.map((v, i) => c * v + s * r2[i]);
    const m2 = r1.map((v, i) => -s * v + c * r2[i]);
    return [r0[0], m1[0], m2[0], r0[1], m1[1], m2[1], r0[2], m1[2], m2[2]];
}
