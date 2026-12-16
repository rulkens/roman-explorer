import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import { DEG } from '../../../skycells.constants';
import { makeTangentProjector } from '../../geometry/makeTangentProjector';
import { sphericalCap } from '../../geometry/sphericalCap';
import { toUnitVector } from '../../geometry/toUnitVector';

/**
 * Area of a small sky polygon ([ra, dec] degrees) in deg²: the shoelace of its corners projected
 * about its own centre. The tangent plane overstates a 4.6' skycell by under 1e-5.
 */
export function skycellAreaDeg2(corners: readonly Vec2[]): number {
    const project = makeTangentProjector(sphericalCap([...corners])!.centre);
    const points = corners.map(([ra, dec]) => project(toUnitVector(ra, dec))!);
    let twice = 0;
    points.forEach(([x0, y0], i) => {
        const [x1, y1] = points[(i + 1) % points.length];
        twice += x0 * y1 - x1 * y0;
    });
    return Math.abs(twice) / 2 / DEG ** 2;
}
