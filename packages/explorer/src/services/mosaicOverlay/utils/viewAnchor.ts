import type { Mat3 } from '@roman-explorer/shared/@types/math/Mat3';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';

/** m · anchor in f64 (m column-major, from `viewBasis`), so the shader adds only the small f32 offset. */
export function viewAnchor(m: Mat3, [x, y, z]: Vec3): Vec3 {
    return [
        m[0] * x + m[3] * y + m[6] * z,
        m[1] * x + m[4] * y + m[7] * z,
        m[2] * x + m[5] * y + m[8] * z,
    ];
}
