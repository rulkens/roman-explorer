import { order2nside, pix2vec_nest, query_disc_inclusive_nest } from '@hscmap/healpix';
import { makeTangentProjector } from '../geometry/makeTangentProjector';
import { pointInPolygon } from '../geometry/pointInPolygon';
import { toUnitVector } from '../geometry/toUnitVector';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/**
 * NESTED pixels of `order` whose centre lies inside the skycell polygon. Candidates are the disc
 * around the skycell centre that reaches its farthest corner; the test runs in a tangent plane
 * about that centre, so the RA 0/360 seam and the poles need no case.
 */
export function skycellPixels(corners: Vec2[], order: number): number[] {
    const vectors = corners.map(([ra, dec]) => toUnitVector(ra, dec));
    const sum = vectors.reduce<Vec3>((s, v) => [s[0] + v[0], s[1] + v[1], s[2] + v[2]], [0, 0, 0]);
    const norm = Math.hypot(...sum);
    const centre: Vec3 = [sum[0] / norm, sum[1] / norm, sum[2] / norm];
    const radius = Math.max(...vectors.map((v) => Math.acos(Math.min(1, dot(v, centre)))));

    const project = makeTangentProjector(centre);
    const polygon = vectors.map((v) => project(v)!);
    const nside = order2nside(order);
    const pixels: number[] = [];
    query_disc_inclusive_nest(nside, centre, radius, (pixel) => {
        const point = project(pix2vec_nest(nside, pixel));
        if (point && pointInPolygon(point, polygon)) pixels.push(pixel);
    });
    return pixels;
}
