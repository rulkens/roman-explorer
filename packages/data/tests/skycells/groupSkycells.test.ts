import { expect, test } from 'vitest';
import type { InventoryRow } from '../../src/@types/skycells/InventoryRow';
import type { Region } from '../../src/@types/skycells/Region';
import { groupSkycells } from '../../src/utils/skycells/groupSkycells';

const group = (rows: InventoryRow[], regions: Region[] = []) =>
    groupSkycells(rows, regions, new Set()).skycells;

const REGION = 'POLYGON ICRS  1 2 3 4 5 6 7 8';

function row(filter: string, overrides: Partial<InventoryRow> = {}): InventoryRow {
    return {
        fileSetName: `r01020_p_v04003001005001_142p27x59y40_${filter.toLowerCase()}`,
        program: 1,
        program_title: 'P1',
        productLevel: '3, 4',
        optical_element: filter,
        exposure_time: 100,
        exposure_start_time: '2026-11-09T11:58:00.5170000',
        s_region: REGION,
        ...overrides,
    };
}

test('groupSkycells keeps the longest exposure when visits share a skycell and filter', () => {
    const longer = row('F158', { fileSetName: 'r02_p_v2_142p27x59y40_f158', exposure_time: 300 });
    const [cell] = group([row('F158', { exposure_time: 100 }), longer]);
    expect(cell.filters).toEqual([
        {
            filter: 'F158',
            fileSetName: longer.fileSetName,
            program: 1,
            exposureTime: 300,
            hasPreview: false,
        },
    ]);
});

test('groupSkycells lists each filter once, sorted by name', () => {
    const [cell] = group([row('F158'), row('F106'), row('F158')]);
    expect(cell.filters.map((f) => f.filter)).toEqual(['F106', 'F158']);
});

test('groupSkycells ignores rows that are not L3 coadds', () => {
    expect(group([row('F158', { productLevel: '1, 2' })])).toEqual([]);
});

test('groupSkycells collects distinct programs', () => {
    const [cell] = group([
        row('F158'),
        row('F106', { program: 2, program_title: 'P2' }),
        row('F129', { program: 2, program_title: 'P2' }),
    ]);
    expect(cell.programs).toEqual([
        { id: 1, title: 'P1' },
        { id: 2, title: 'P2' },
    ]);
});

test('groupSkycells breaks exposure ties by higher program, then fileSetName', () => {
    const low = row('F158', { program: 1006, fileSetName: 'r1_p_v1_142p27x59y40_f158' });
    const high = row('F158', { program: 1020, fileSetName: 'r0_p_v1_142p27x59y40_f158' });
    expect(group([high, low])[0].filters[0].program).toBe(1020);
    expect(group([low, high])[0].filters[0].program).toBe(1020);
    const a = row('F158', { fileSetName: 'r1_p_v1_142p27x59y40_f158' });
    const b = row('F158', { fileSetName: 'r2_p_v1_142p27x59y40_f158' });
    expect(group([a, b])[0].filters[0].fileSetName).toBe(b.fileSetName);
    expect(group([b, a])[0].filters[0].fileSetName).toBe(b.fileSetName);
});

test('groupSkycells counts the rows it loses to an unparsable region, not later bad rows of a known skycell', () => {
    const bad = (filter: string) => row(filter, { s_region: 'garbage' });
    const { skycells, dropped } = groupSkycells(
        [bad('F158'), row('F106'), bad('F184')],
        [],
        new Set(),
    );
    expect(dropped).toBe(1); // the first row had no cell to borrow corners from
    expect(skycells[0].filters.map((f) => f.filter)).toEqual(['F106', 'F184']);
});

test('groupSkycells takes the latest visit inside a latest region and the longest exposure outside it', () => {
    // 0.08° cells on the equator: one at RA 100 inside the region, one at RA 110 far outside it
    const visits = (skycell: string, ra: number) => {
        const s_region = `POLYGON ICRS  ${ra - 0.04} -0.04 ${ra + 0.04} -0.04 ${ra + 0.04} 0.04 ${ra - 0.04} 0.04`;
        const at = (start: string, exposure_time: number) =>
            row('F146', {
                fileSetName: `r1_p_v${exposure_time}_${skycell}_f146`,
                s_region,
                exposure_start_time: start,
                exposure_time,
            });
        return [at('2026-11-01T00:00:00', 240), at('2026-11-09T11:58:00.5170000', 60)];
    };
    const latest: Region = { name: 'Field', centre: [100, 0], radiusDeg: 0.6, visit: 'latest' };
    const [inside, outside] = group([...visits('a', 100), ...visits('b', 110)], [latest]);
    expect(inside.filters[0].exposureTime).toBe(60);
    expect(outside.filters[0].exposureTime).toBe(240);
});

test('groupSkycells marks only the picked coadd previewed', () => {
    const loser = row('F158', { fileSetName: 'r01_p_v1_142p27x59y40_f158', exposure_time: 100 });
    const winner = row('F158', { fileSetName: 'r02_p_v2_142p27x59y40_f158', exposure_time: 300 });
    const winnerF106 = row('F106');
    const previewed = new Set([loser.fileSetName, winnerF106.fileSetName]);
    const [cell] = groupSkycells([loser, winner, winnerF106], [], previewed).skycells;
    // a preview of the losing visit is not this pair's preview
    expect(cell.filters.map((f) => [f.fileSetName, f.hasPreview])).toEqual([
        [winnerF106.fileSetName, true],
        [winner.fileSetName, false],
    ]);
});

test('groupSkycells lists every visit of a deepest pair, longest first, and the latest alone for a latest region', () => {
    // 0.08° cells on the equator: one at RA 100 inside a latest region, one at RA 110 outside every region.
    const visits = (skycell: string, ra: number) => {
        const s_region = `POLYGON ICRS  ${ra - 0.04} -0.04 ${ra + 0.04} -0.04 ${ra + 0.04} 0.04 ${ra - 0.04} 0.04`;
        const at = (start: string, exposure_time: number) =>
            row('F146', {
                fileSetName: `r01020_p_v${exposure_time}_${skycell}_f146`,
                s_region,
                exposure_start_time: start,
                exposure_time,
                program: 1020,
            });
        return [
            at('2026-11-01T00:00:00', 240),
            at('2026-11-09T00:00:00', 60),
            at('2026-11-05T00:00:00', 120),
        ];
    };
    const latest: Region = { name: 'Field', centre: [100, 0], radiusDeg: 0.6, visit: 'latest' };
    const { visits: planned } = groupSkycells(
        [...visits('a', 100), ...visits('b', 110)],
        [latest],
        new Set(),
    );
    const names = (fileSetName: string) => planned.get(fileSetName)!.map((v) => v.fileSetName);
    expect(names('r01020_p_v60_a_f146')).toEqual(['r01020_p_v60_a_f146']);
    expect(names('r01020_p_v240_b_f146')).toEqual([
        'r01020_p_v240_b_f146',
        'r01020_p_v120_b_f146',
        'r01020_p_v60_b_f146',
    ]);
    expect(planned.get('r01020_p_v240_b_f146')![0]).toEqual({
        program: 1020,
        fileSetName: 'r01020_p_v240_b_f146',
    });
});
