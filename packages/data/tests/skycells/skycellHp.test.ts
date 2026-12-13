import { ang2pix_nest } from '@hscmap/healpix';
import { expect, test } from 'vitest';
import { HP_ORDER } from '../../src/skycells.constants';
import { skycellHp } from '../../src/utils/skycells/skycellHp';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

const pixel = (ra: number, dec: number) =>
    ang2pix_nest(2 ** HP_ORDER, (90 - dec) * (Math.PI / 180), ra * (Math.PI / 180));

test('skycellHp is the pixel of the skycell centre', () => {
    const corners: Vec2[] = [
        [10.45, 0.45],
        [10.55, 0.45],
        [10.55, 0.55],
        [10.45, 0.55],
    ];
    expect(skycellHp(corners)).toBe(pixel(10.5, 0.5));
});

test('skycellHp of a skycell straddling RA 0 is the pixel near RA 0', () => {
    const corners: Vec2[] = [
        [359.95, -0.05],
        [0.05, -0.05],
        [0.05, 0.05],
        [359.95, 0.05],
    ];
    expect(skycellHp(corners)).toBe(pixel(0, 0));
});
