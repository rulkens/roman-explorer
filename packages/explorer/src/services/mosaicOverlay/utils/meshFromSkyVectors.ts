import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import type { SkyMesh } from '../../../@types/overlay/SkyMesh';

/** Packs a (grid+1)² lattice of unit vectors (row-major) with its uv into a mesh; the anchor is their normalised mean. */
export function meshFromSkyVectors(vectors: Vec3[], uv: number[], grid: number): SkyMesh {
    const sum = vectors.reduce((s, v) => [s[0] + v[0], s[1] + v[1], s[2] + v[2]], [0, 0, 0]);
    const norm = Math.hypot(...sum);
    const anchor: Vec3 = [sum[0] / norm, sum[1] / norm, sum[2] / norm];
    const offsets = new Float32Array(vectors.length * 3);
    vectors.forEach((v, n) =>
        offsets.set([v[0] - anchor[0], v[1] - anchor[1], v[2] - anchor[2]], n * 3),
    );
    const stride = grid + 1;
    const indices = new Uint32Array(grid * grid * 6);
    for (let j = 0; j < grid; j++) {
        for (let i = 0; i < grid; i++) {
            const a = j * stride + i;
            indices.set(
                [a, a + 1, a + stride, a + 1, a + stride + 1, a + stride],
                (j * grid + i) * 6,
            );
        }
    }
    return { anchor, offsets, uv: new Float32Array(uv), indices };
}
