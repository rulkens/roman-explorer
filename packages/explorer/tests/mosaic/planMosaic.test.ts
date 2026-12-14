import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import { describe, expect, it } from 'vitest';
import { planMosaic } from '../../src/utils/mosaic/planMosaic';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

const filters = ['F062', 'F106', 'F158'];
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
    hasPreview: false,
});

describe('planMosaic', () => {
    it('reports capped above 64 skycells', () => {
        const many = (n: number) => Array.from({ length: n }, (_, i) => cell(`c${i}`));
        expect(planMosaic(many(65), filters)).toEqual({ status: 'capped', count: 65 });
        expect(planMosaic(many(64), filters).status).toBe('ok');
    });

    it('a tile has one layer per mix filter the skycell has, in mix order', () => {
        const plan = planMosaic([cell('a', [entry('F158', 1020), entry('F106', 7)])], filters);
        if (plan.status !== 'ok') throw new Error('expected ok');
        expect(plan.tiles[0].layers).toEqual([
            { filter: 'F106', coadd: { program: 7, fileSetName: 'set_7_f106' } },
            { filter: 'F158', coadd: { program: 1020, fileSetName: 'set_1020_f158' } },
        ]);
        expect(plan.tiles[0].corners).toBe(corners);
    });

    it('a skycell with none of the mix filters gets no tile; an empty mix plans none', () => {
        const cells = [cell('a', [entry('F106', 7)]), cell('b', [entry('F213', 7)])];
        const plan = planMosaic(cells, filters);
        if (plan.status !== 'ok') throw new Error('expected ok');
        expect(plan.tiles.map((t) => t.name)).toEqual(['a']);
        expect(planMosaic(cells, [])).toEqual({ status: 'ok', finestLevel: 0, tiles: [] });
    });

    it('planMosaic draws 16 tiles from level 0 and 17 from level 3', () => {
        const tiled = (n: number) =>
            Array.from({ length: n }, (_, i) => cell(`c${i}`, [entry('F158', 1)]));
        const finest = (n: number) => {
            const plan = planMosaic(tiled(n), filters);
            return plan.status === 'ok' ? plan.finestLevel : null;
        };
        expect([finest(16), finest(17)]).toEqual([0, 3]);
        // Tiles count, not skycells: 17 skycells of which one has no mix filter are 16 tiles.
        expect(planMosaic([...tiled(16), cell('bare')], filters)).toMatchObject({ finestLevel: 0 });
    });
});
