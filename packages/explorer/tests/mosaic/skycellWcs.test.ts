import { describe, expect, it } from 'vitest';
import type { WcsHeader } from '../../src/@types/mosaic/WcsHeader';
import { skycellWcs } from '../../src/utils/mosaic/skycellWcs';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

const SIZE = 540;
const DEG = Math.PI / 180;

// Textbook TAN inverse (FITS WCS paper II), written without reference to skycellWcs.
function pixelToSky(w: WcsHeader, x: number, y: number): Vec2 {
    const xi = (w.CD1_1 * (x - w.CRPIX1) + w.CD1_2 * (y - w.CRPIX2)) * DEG;
    const eta = (w.CD2_1 * (x - w.CRPIX1) + w.CD2_2 * (y - w.CRPIX2)) * DEG;
    const [a0, d0] = [w.CRVAL1 * DEG, w.CRVAL2 * DEG];
    const rho = Math.hypot(xi, eta);
    const c = Math.atan(rho);
    const dec = Math.asin(Math.cos(c) * Math.sin(d0) + (eta * Math.sin(c) * Math.cos(d0)) / rho);
    const ra =
        a0 +
        Math.atan2(
            xi * Math.sin(c),
            rho * Math.cos(d0) * Math.cos(c) - eta * Math.sin(d0) * Math.sin(c),
        );
    return [(ra / DEG + 360) % 360, dec / DEG];
}

// Pixel edges of a FITS image run 0.5 to N + 0.5; y is up, so (0.5, 0.5) is bottom-left.
// s_region order is east-south, east-north, west-north, west-south = BL, TL, TR, BR.
const imageCorners: Vec2[] = [
    [0.5, 0.5],
    [0.5, SIZE + 0.5],
    [SIZE + 0.5, SIZE + 0.5],
    [SIZE + 0.5, 0.5],
];

const skycells: Record<string, Vec2[]> = {
    'NGC 2862 skycell': [
        [141.227061573, 26.713247477],
        [141.226581865, 26.789618146],
        [141.141027408, 26.789173987],
        [141.141566026, 26.712804804],
    ],
    'a skycell straddling RA 0/360': [
        [0.04, -0.04],
        [0.04, 0.04],
        [359.96, 0.04],
        [359.96, -0.04],
    ],
};

describe('skycellWcs', () => {
    it.each(Object.entries(skycells))(
        'maps each image corner to its skycell corner: %s',
        (_, corners) => {
            const wcs = skycellWcs(corners, SIZE);
            expect([wcs.NAXIS1, wcs.NAXIS2]).toEqual([SIZE, SIZE]);
            imageCorners.forEach(([x, y], i) => {
                const [ra, dec] = pixelToSky(wcs, x, y);
                const dRa = ((ra - corners[i][0] + 540) % 360) - 180;
                expect(Math.abs(dRa)).toBeLessThan(1e-6);
                expect(Math.abs(dec - corners[i][1])).toBeLessThan(1e-6);
            });
        },
    );
});
