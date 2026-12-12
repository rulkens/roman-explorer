import { ang2vec, vec2pix_nest } from '@hscmap/healpix';
import { HP_ORDER } from '../skycells.constants';

/** Order-HP_ORDER NESTED pixel of the skycell centre: the mean of corner unit vectors, so RA 0/360 needs no case. */
export function skycellHp(corners: [number, number][]): number {
    const sum: [number, number, number] = [0, 0, 0];
    for (const [ra, dec] of corners) {
        const v = ang2vec((90 - dec) * (Math.PI / 180), ra * (Math.PI / 180)); // theta = colatitude
        for (let i = 0; i < 3; i++) sum[i] += v[i];
    }
    return vec2pix_nest(2 ** HP_ORDER, sum); // vec2pix normalises
}
