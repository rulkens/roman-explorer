import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import { DEG } from '@roman-explorer/data/skycells.constants';
import { MOLLWEIDE_STEPS } from './sky.constants';

/**
 * Mollweide position of a sky point, degrees in, map units out: the ellipse spans x in ±2√2 and
 * y in ±√2. RA 0 sits in the middle and grows to the left (east left, as seen from inside the
 * sphere); north is +y, so an SVG flips y.
 */
export function mollweide(raDeg: number, decDeg: number): Vec2 {
    const lambda = -(((((raDeg + 180) % 360) + 360) % 360) - 180) * DEG;
    const phi = decDeg * DEG;
    let theta = phi;
    if (Math.abs(decDeg) < 90) {
        for (let i = 0; i < MOLLWEIDE_STEPS; i++)
            theta -=
                (2 * theta + Math.sin(2 * theta) - Math.PI * Math.sin(phi)) /
                (2 + 2 * Math.cos(2 * theta));
    }
    return [((2 * Math.SQRT2) / Math.PI) * lambda * Math.cos(theta), Math.SQRT2 * Math.sin(theta)];
}
