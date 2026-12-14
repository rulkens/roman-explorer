import { dot } from '@roman-explorer/data/geometry/dot';
import { toUnitVector } from '@roman-explorer/data/geometry/toUnitVector';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import type { CellCorners } from '../../@types/mosaic/CellCorners';

/**
 * `items` by the angle between `centre` and each one's corner centroid, nearest first; a new array.
 * Corners are [ra, dec] degrees. The centroid is the normalised sum of the corners' unit vectors, so the
 * order holds across RA 0 and does not depend on the cells being one size.
 */
export function nearestFirst<T extends CellCorners>(items: readonly T[], centre: Vec2): T[] {
    const towards = toUnitVector(centre[0], centre[1]);
    const cosineOf = ({ corners }: T) => {
        const sum: Vec3 = [0, 0, 0];
        for (const [ra, dec] of corners) toUnitVector(ra, dec).forEach((v, i) => (sum[i] += v));
        return dot(towards, sum) / Math.hypot(...sum);
    };
    const cosines = new Map(items.map((item) => [item, cosineOf(item)] as const));
    return [...items].sort((a, b) => cosines.get(b)! - cosines.get(a)!);
}
