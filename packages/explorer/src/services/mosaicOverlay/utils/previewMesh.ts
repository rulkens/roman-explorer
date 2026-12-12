import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import { toUnitVector } from '@roman-explorer/data/geometry/toUnitVector';
import type { SkyMesh } from '../../../@types/overlay/SkyMesh';
import { PREVIEW_CORNER_ORDER } from '../../../utils/mosaic/mosaic.constants';
import { meshFromSkyVectors } from './meshFromSkyVectors';

/**
 * The sky mesh of the float core inside a preview: spherical bilinear (vector bilinear, renormalised; a cell
 * is far too small for slerp to differ) over the full-cell `corners`, spanning [inset, 1 - inset].
 * `corners[k]` sits at PREVIEW_CORNER_ORDER[k] of the (s, t) square; uv is that (s, t), FITS-oriented like the order,
 * so t runs north: a PNG texture (row 0 its north edge) is sampled at v = 1 - t.
 */
export function previewMesh(corners: Vec2[], inset: number, grid: number): SkyMesh {
    const units = corners.map(([ra, dec]) => toUnitVector(ra, dec));
    const vectors: Vec3[] = [];
    const uv: number[] = [];
    for (let j = 0; j <= grid; j++) {
        for (let i = 0; i <= grid; i++) {
            const s = inset + ((1 - 2 * inset) * i) / grid;
            const t = inset + ((1 - 2 * inset) * j) / grid;
            const sum: Vec3 = [0, 0, 0];
            PREVIEW_CORNER_ORDER.forEach(([a, b], k) => {
                const w = (a ? s : 1 - s) * (b ? t : 1 - t);
                for (let c = 0; c < 3; c++) sum[c] += w * units[k][c];
            });
            const norm = Math.hypot(...sum);
            vectors.push([sum[0] / norm, sum[1] / norm, sum[2] / norm]);
            uv.push(s, t);
        }
    }
    return meshFromSkyVectors(vectors, uv, grid);
}
