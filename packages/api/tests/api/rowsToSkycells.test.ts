import { expect, test } from 'vitest';
import { rowsToSkycells } from '../../src/utils/rowsToSkycells';

test('rowsToSkycells groups coadds and programs under their skycell', () => {
    const coadd = (skycell: string, filter: string, has_preview = 0) => ({
        skycell,
        filter,
        file_set_name: `${skycell}_${filter}`,
        program: 1,
        exposure_time: 100,
        has_preview,
    });
    const result = rowsToSkycells(
        [
            { name: 'a', corners: '[[1,2],[3,4]]' },
            { name: 'b', corners: '[[5,6]]' },
        ],
        [coadd('a', 'F158', 1), coadd('a', 'F106'), coadd('b', 'F158')],
        [
            { skycell: 'a', id: 1, title: 'P' },
            { skycell: 'b', id: 1, title: 'P' },
        ],
    );
    expect(result.map((c) => [c.name, c.filters.map((f) => f.filter), c.programs])).toEqual([
        ['a', ['F106', 'F158'], [{ id: 1, title: 'P' }]],
        ['b', ['F158'], [{ id: 1, title: 'P' }]],
    ]);
    expect(result[0].filters.map((f) => f.hasPreview)).toEqual([false, true]);
    expect(result[0].corners).toEqual([
        [1, 2],
        [3, 4],
    ]);
});
