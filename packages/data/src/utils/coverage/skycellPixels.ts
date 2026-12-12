import { order2nside, pix2vec_nest, query_disc_inclusive_nest } from '@hscmap/healpix';
import { makeTangentProjector } from '../geometry/makeTangentProjector';
import { pointInPolygon } from '../geometry/pointInPolygon';
import { sphericalCap } from '../geometry/sphericalCap';
import { toUnitVector } from '../geometry/toUnitVector';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

/**
 * NESTED pixels of `order` whose centre lies inside the skycell polygon. Candidates are the disc
 * around the skycell centre that reaches its farthest corner; the test runs in a tangent plane
 * about that centre, so the RA 0/360 seam and the poles need no case.
 */
export function skycellPixels(corners: Vec2[], order: number): number[] {
    const { centre, radius } = sphericalCap(corners)!;
    const project = makeTangentProjector(centre);
    const polygon = corners.map(([ra, dec]) => project(toUnitVector(ra, dec))!);
    const nside = order2nside(order);
    const pixels: number[] = [];
    query_disc_inclusive_nest(nside, centre, radius, (pixel) => {
        const point = project(pix2vec_nest(nside, pixel));
        if (point && pointInPolygon(point, polygon)) pixels.push(pixel);
    });
    return pixels;
}
