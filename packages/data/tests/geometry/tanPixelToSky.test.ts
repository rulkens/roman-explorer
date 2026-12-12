import { expect, test } from 'vitest';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import { tanPixelToSky } from '../../src/utils/geometry/tanPixelToSky';
import type { TanWcs } from '../../src/@types/levels/TanWcs';

const CROP = 100;
// NGC 2862 F158 skycell, file WCS shifted onto the 4800 core (crpix - CROP).
const wcs: TanWcs = {
    crval: [141.92307692307693, 27.486426250381285],
    crpix: [-40700.5 - CROP, 50499.5 - CROP],
    cd: [-1.5277777777777777e-5, 0, 0, 1.5277777777777777e-5],
};

// s_region corners of r01020_p_v04003001005001_142p27x59y40_f158 in packages/data/mast/inventory.jsonl
const S_REGION: Vec2[] = [
    [141.227061573, 26.713247477],
    [141.226581865, 26.789618146],
    [141.141027408, 26.789173987],
    [141.141566026, 26.712804804],
];

test('tanPixelToSky puts the core corners on the skycell s_region', () => {
    const lo = -0.5 - CROP;
    const hi = 4999.5 - CROP;
    // full-frame corners in core pixels [col, row], in s_region order
    const corners: Vec2[] = [
        [lo, lo],
        [lo, hi],
        [hi, hi],
        [hi, lo],
    ];
    corners.forEach((pixel, i) => {
        const [ra, dec] = tanPixelToSky(wcs, pixel);
        const [expectedRa, expectedDec] = S_REGION[i];
        const errArcsec =
            Math.hypot((ra - expectedRa) * Math.cos((dec * Math.PI) / 180), dec - expectedDec) *
            3600;
        expect(errArcsec).toBeLessThan(0.2);
    });
});

test('tanPixelToSky returns crval at crpix', () => {
    const [ra, dec] = tanPixelToSky(wcs, wcs.crpix);
    expect(ra).toBeCloseTo(wcs.crval[0], 12);
    expect(dec).toBeCloseTo(wcs.crval[1], 12);
});
