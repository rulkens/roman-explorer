import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import { describe, expect, it } from 'vitest';
import type { FilterColor } from '../../src/@types/color/FilterColor';
import { planMosaic } from '../../src/utils/mosaic/planMosaic';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

const colors: FilterColor[] = [
    { filter: 'F062', color: [0, 0, 1] },
    { filter: 'F106', color: [0, 1, 0] },
    { filter: 'F158', color: [1, 0, 0] },
];
const corners: Vec2[] = [
    [10, 0],
    [10, 0.1],
    [9.9, 0.1],
    [9.9, 0],
];
const cell = (name: string, filters: Skycell['filters'] = []): Skycell => ({
    name,
    corners,
    programs: [],
    filters,
});
const entry = (filter: string, program: number) => ({
    filter,
    fileSetName: `set_${program}_${filter.toLowerCase()}`,
    program,
    exposureTime: 100,
});

describe('planMosaic', () => {
    it('reports capped above 64 skycells', () => {
        const many = (n: number) => Array.from({ length: n }, (_, i) => cell(`c${i}`));
        expect(planMosaic(many(65), colors)).toEqual({ status: 'capped', count: 65 });
        expect(planMosaic(many(64), colors).status).toBe('ok');
    });

    it('a tile has one layer per mix filter the skycell has, in mix order, with its colour', () => {
        const plan = planMosaic([cell('a', [entry('F158', 1020), entry('F106', 7)])], colors);
        if (plan.status !== 'ok') throw new Error('expected ok');
        expect(plan.tiles[0].layers).toEqual([
            { coadd: { program: 7, fileSetName: 'set_7_f106' }, color: [0, 1, 0] },
            { coadd: { program: 1020, fileSetName: 'set_1020_f158' }, color: [1, 0, 0] },
        ]);
        expect(plan.tiles[0].corners).toBe(corners);
    });

    it('a skycell with none of the mix filters gets no tile; an empty mix plans none', () => {
        const cells = [cell('a', [entry('F106', 7)]), cell('b', [entry('F213', 7)])];
        const plan = planMosaic(cells, colors);
        if (plan.status !== 'ok') throw new Error('expected ok');
        expect(plan.tiles.map((t) => t.name)).toEqual(['a']);
        expect(planMosaic(cells, [])).toEqual({ status: 'ok', tiles: [] });
    });
});
