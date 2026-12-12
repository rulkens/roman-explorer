import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import { describe, expect, it } from 'vitest';
import { planMosaic } from '../../src/utils/mosaic/planMosaic';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

const rgb = { r: 'F158', g: 'F106', b: 'F062' };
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
        expect(planMosaic(many(65), rgb)).toEqual({ status: 'capped', count: 65 });
        expect(planMosaic(many(64), rgb).status).toBe('ok');
    });

    it("names the coadd of each channel's filter entry, null where the cell lacks it", () => {
        const plan = planMosaic([cell('a', [entry('F158', 1020), entry('F106', 7)])], rgb);
        if (plan.status !== 'ok') throw new Error('expected ok');
        expect(plan.tiles[0].channels).toEqual([
            { program: 1020, fileSetName: 'set_1020_f158' },
            { program: 7, fileSetName: 'set_7_f106' },
            null,
        ]);
        expect(plan.tiles[0].corners).toBe(corners);
    });
});
