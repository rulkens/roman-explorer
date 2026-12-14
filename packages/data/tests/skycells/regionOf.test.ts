import { expect, test } from 'vitest';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { Region } from '../../src/@types/skycells/Region';
import { regionOf } from '../../src/utils/skycells/regionOf';

/** Corners of a 0.08° square cell about [ra, dec]; near the equator a degree of RA is a degree of arc. */
function cell(ra: number, dec: number): Vec2[] {
    return [
        [ra - 0.04, dec - 0.04],
        [ra + 0.04, dec - 0.04],
        [ra + 0.04, dec + 0.04],
        [ra - 0.04, dec + 0.04],
    ];
}

const region = (name: string, centre: Vec2): Region => ({ name, centre, radiusDeg: 0.6 });

test('regionOf finds a skycell whose centre is inside and not one whose corner alone is', () => {
    const field = region('Field', [100, 0]);
    expect(regionOf(cell(100.5, 0), [field])).toBe(field); // centre 0.5° away
    // centre 0.63° away; its nearest corner [100.59, ±0.04] is about 0.591° away
    expect(regionOf(cell(100.63, 0), [field])).toBeNull();
});

test('regionOf gives the first of two overlapping regions', () => {
    const west = region('West', [100, 0]);
    const east = region('East', [100.6, 0]);
    expect(regionOf(cell(100.3, 0), [west, east])).toBe(west);
    expect(regionOf(cell(100.3, 0), [east, west])).toBe(east);
});

test('regionOf works across RA 0/360', () => {
    const field = region('Field', [359.9, 0]);
    expect(regionOf(cell(0.1, 0), [field])).toBe(field); // 0.2° away across the seam
});
