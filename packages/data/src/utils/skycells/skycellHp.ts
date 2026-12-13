import { vec2pix_nest } from '@hscmap/healpix';
import { HP_ORDER } from '../../skycells.constants';
import { sphericalCap } from '../geometry/sphericalCap';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

/** Order-HP_ORDER NESTED pixel of the skycell centre (see sphericalCap). */
export function skycellHp(corners: Vec2[]): number {
    return vec2pix_nest(2 ** HP_ORDER, sphericalCap(corners)!.centre);
}
