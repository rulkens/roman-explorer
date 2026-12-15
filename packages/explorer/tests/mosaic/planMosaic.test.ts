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
const entry = (filter: string, program: number, hasPreview = false) => ({
    filter,
    fileSetName: `set_${program}_${filter.toLowerCase()}`,
    program,
    exposureTime: 100,
    hasPreview,
});

describe('planMosaic', () => {
    it('reports capped above 256 skycells', () => {
        const many = (n: number) => Array.from({ length: n }, (_, i) => cell(`c${i}`));
        expect(planMosaic(many(257), filters)).toEqual({ status: 'capped', count: 257 });
        expect(planMosaic(many(256), filters).status).toBe('ok');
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
        expect(planMosaic(cells, [])).toEqual({
            status: 'ok',
            coldBuildLevel: 0,
            tiles: [],
            striped: [],
            toBuild: [],
        });
    });

    it('planMosaic builds 16 tiles cold from level 0 and 17 from level 3', () => {
        const tiled = (n: number) =>
            Array.from({ length: n }, (_, i) => cell(`c${i}`, [entry('F158', 1)]));
        const coldBuild = (n: number) => {
            const plan = planMosaic(tiled(n), filters);
            return plan.status === 'ok' ? plan.coldBuildLevel : null;
        };
        expect([coldBuild(16), coldBuild(17)]).toEqual([0, 3]);
        // Tiles count, not skycells: 17 skycells of which one has no mix filter are 16 tiles.
        expect(planMosaic([...tiled(16), cell('bare')], filters)).toMatchObject({
            coldBuildLevel: 0,
        });
    });

    it('planMosaic above 16 keeps every pair, lists the unpreviewed to build and stripes skycells with none previewed', () => {
        const full = Array.from({ length: 10 }, (_, i) =>
            cell(`full${i}`, [
                entry('F062', 1, true),
                entry('F106', 1, true),
                entry('F158', 1, true),
            ]),
        );
        const partial = cell('partial', [entry('F106', 2), entry('F158', 2, true)]);
        const bare = Array.from({ length: 6 }, (_, i) => cell(`bare${i}`, [entry('F158', 10 + i)]));
        const plan = planMosaic([...full, partial, ...bare], filters);
        if (plan.status !== 'ok') throw new Error('expected ok');

        expect(plan.coldBuildLevel).toBe(3);
        expect(plan.tiles).toHaveLength(17);
        expect(plan.tiles.find((t) => t.name === 'partial')!.layers.map((l) => l.filter)).toEqual([
            'F106',
            'F158',
        ]);
        expect(plan.toBuild).toEqual(['set_2_f106', ...bare.map((_, i) => `set_${10 + i}_f158`)]);
        expect(plan.striped.map((c) => c.name)).toEqual(bare.map((c) => c.name));
    });

    it('planMosaic at 16 draws every pair, previewed or not', () => {
        const cells = Array.from({ length: 16 }, (_, i) =>
            cell(`c${i}`, [entry('F106', i), entry('F158', i, true)]),
        );
        const plan = planMosaic(cells, filters);
        if (plan.status !== 'ok') throw new Error('expected ok');
        expect(plan.tiles.flatMap((t) => t.layers)).toHaveLength(32);
        expect(plan.toBuild).toHaveLength(32);
        expect(plan.striped).toEqual([]);
    });
});
