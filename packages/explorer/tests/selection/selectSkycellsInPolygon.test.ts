import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import { describe, expect, it } from 'vitest';
import type { SkyPolygon } from '../../src/@types/sky/SkyPolygon';
import { selectSkycellsInPolygon } from '../../src/utils/selection/selectSkycellsInPolygon';

function cell(name: string, ra: number, dec: number, size = 0.1): Skycell {
    const h = size / 2;
    return {
        name,
        corners: [
            [ra - h, dec - h],
            [ra + h, dec - h],
            [ra + h, dec + h],
            [ra - h, dec + h],
        ],
        programs: [],
        filters: [],
    };
}

function box(ra0: number, ra1: number, dec0: number, dec1: number): SkyPolygon {
    return [
        [ra0, dec0],
        [ra1, dec0],
        [ra1, dec1],
        [ra0, dec1],
    ];
}

const names = (cells: Skycell[]) => cells.map((c) => c.name);

describe('selectSkycellsInPolygon', () => {
    it('selects skycells whose outline overlaps the polygon', () => {
        const cells = [cell('in', 10.5, 0.5), cell('out', 12, 0.5)];
        expect(names(selectSkycellsInPolygon(cells, box(10, 11, 0, 1)))).toEqual(['in']);
    });

    it('selects a skycell when the polygon sits wholly inside it', () => {
        const cells = [cell('big', 10.5, 0.5)];
        expect(names(selectSkycellsInPolygon(cells, box(10.495, 10.505, 0.495, 0.505)))).toEqual([
            'big',
        ]);
    });

    it('selects a skycell crossed by a thin polygon with no vertex inside it', () => {
        const cells = [cell('crossed', 10.5, 0.5)];
        expect(names(selectSkycellsInPolygon(cells, box(9, 13, 0.49, 0.51)))).toEqual(['crossed']);
    });

    it('handles a polygon straddling RA 0/360', () => {
        const cells = [cell('west', 359.95, 0), cell('east', 0.05, 0), cell('far', 180, 0)];
        expect(names(selectSkycellsInPolygon(cells, box(359.9, 0.1, -0.1, 0.1))).sort()).toEqual([
            'east',
            'west',
        ]);
    });

    it('selects the real skycell at Dec -70', () => {
        const real: Skycell = {
            name: 'real',
            corners: [
                [81.121076164, -69.850979606],
                [81.126014026, -69.774667517],
                [80.90522214, -69.772811437],
                [80.899491558, -69.849116012],
            ],
            programs: [],
            filters: [],
        };
        expect(selectSkycellsInPolygon([real], box(81, 81.02, -69.82, -69.8))).toEqual([real]);
        expect(selectSkycellsInPolygon([real], box(81.3, 81.4, -69.82, -69.8))).toEqual([]);
    });

    it('selects skycells inside a polygon around the pole', () => {
        const cells = [cell('pole', 45, -89.95), cell('away', 45, -89)];
        const polygon: SkyPolygon = [
            [0, -89.8],
            [90, -89.8],
            [180, -89.8],
            [270, -89.8],
        ];
        expect(names(selectSkycellsInPolygon(cells, polygon))).toEqual(['pole']);
    });

    it('keeps a skycell near the edge of a box about 6 degrees in radius', () => {
        // Regression: the cap prefilter once added degrees to radians, so near 2π degrees it shrank to ~2.5°.
        const cells = [cell('edge', 104, 0)];
        expect(names(selectSkycellsInPolygon(cells, box(95.6, 104.4, -4.4, 4.4)))).toEqual([
            'edge',
        ]);
    });

    it('returns nothing for a polygon wider than 80 degrees from its centre', () => {
        const cells = [cell('a', 0, 0), cell('b', 120, 0)];
        expect(
            selectSkycellsInPolygon(cells, [
                [0, 0],
                [120, 0],
                [240, 0],
            ]),
        ).toEqual([]);
    });
});
