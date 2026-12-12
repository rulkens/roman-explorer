import { order2nside, pix2ang_nest } from '@hscmap/healpix';
import { expect, test } from 'vitest';
import { DEG } from '../../src/skycells.constants';
import { skycellPixels } from '../../src/utils/coverage/skycellPixels';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

const ORDER = 11;
const square = (ra: number, dec: number, half: number): Vec2[] => {
    const k = half / Math.cos(dec * DEG); // RA degrees shrink with cos(dec)
    return [
        [ra - k, dec - half],
        [ra + k, dec - half],
        [ra + k, dec + half],
        [ra - k, dec + half],
    ];
};
const centreOf = (pixel: number) => {
    const { theta, phi } = pix2ang_nest(order2nside(ORDER), pixel);
    return { ra: (((phi / DEG) % 360) + 360) % 360, dec: 90 - theta / DEG };
};

// 4.6' skycell = 0.0383 deg half-side; 1.7' pixels, so about 7 pixels per skycell.
const HALF = 0.0383;

test.each([
    ['mid-sky', 150, 20],
    ['straddling RA 0', 0, 5],
    ['near the north pole', 123, 89.9],
])('skycellPixels of a skycell %s keeps centres inside and drops those outside', (_, ra, dec) => {
    const pixels = skycellPixels(square(ra, dec, HALF), ORDER);
    expect(pixels.length).toBeGreaterThan(3);
    expect(pixels.length).toBeLessThan(13);
    const cosDec = Math.cos(dec * DEG);
    for (const pixel of pixels) {
        const c = centreOf(pixel);
        const dRa = ((c.ra - ra + 540) % 360) - 180;
        expect(Math.abs(dRa) * cosDec).toBeLessThan(HALF * 1.05 + 0.002);
        expect(Math.abs(c.dec - dec)).toBeLessThan(HALF * 1.05 + 0.002);
    }
});

test('skycellPixels covers the skycell: the filled area is near its area', () => {
    const pixels = skycellPixels(square(150, 20, HALF), ORDER);
    const pixelArea = (4 * Math.PI) / (12 * 4 ** ORDER) / DEG ** 2;
    const skycellArea = (2 * HALF) ** 2;
    expect(pixels.length * pixelArea).toBeGreaterThan(skycellArea * 0.6);
    expect(pixels.length * pixelArea).toBeLessThan(skycellArea * 1.5);
});
