import { ang2vec, vec2pix_nest } from '@hscmap/healpix';
import { DEG, HP_ORDER } from '../skycells.constants';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';

/** Order-HP_ORDER NESTED pixel of the skycell centre: the mean of corner unit vectors, so RA 0/360 needs no case. */
export function skycellHp(corners: Vec2[]): number {
    const sum: Vec3 = [0, 0, 0];
    for (const [ra, dec] of corners) {
        const v = ang2vec((90 - dec) * DEG, ra * DEG); // theta = colatitude
        for (let i = 0; i < 3; i++) sum[i] += v[i];
    }
    return vec2pix_nest(2 ** HP_ORDER, sum); // vec2pix normalises
}
