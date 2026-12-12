import { expect, test } from 'vitest';
import { rowsToSkycells } from '../../src/utils/rowsToSkycells';

test('rowsToSkycells groups coadds and programs under their skycell', () => {
    const coadd = (skycell: string, filter: string) => ({
        skycell,
        filter,
        file_set_name: `${skycell}_${filter}`,
        program: 1,
        exposure_time: 100,
    });
    const result = rowsToSkycells(
        [
            { name: 'a', hp: 1, corners: '[[1,2],[3,4]]' },
            { name: 'b', hp: 2, corners: '[[5,6]]' },
        ],
        [coadd('a', 'F158'), coadd('a', 'F106'), coadd('b', 'F158')],
        [
            { skycell: 'a', id: 1, title: 'P' },
            { skycell: 'b', id: 1, title: 'P' },
        ],
    );
    expect(result.map((c) => [c.name, c.filters.map((f) => f.filter), c.programs])).toEqual([
        ['a', ['F106', 'F158'], [{ id: 1, title: 'P' }]],
        ['b', ['F158'], [{ id: 1, title: 'P' }]],
    ]);
    expect(result[0].corners).toEqual([
        [1, 2],
        [3, 4],
    ]);
});
