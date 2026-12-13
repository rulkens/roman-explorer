import { expect, test } from 'vitest';
import type { Skycell } from '../../src/@types/skycells/Skycell';
import { seedSql } from '../../src/utils/seedSql/seedSql';
import { skycellHp } from '../../src/utils/skycells/skycellHp';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

const CORNERS: Vec2[] = [
    [10, 0],
    [11, 0],
    [11, 1],
    [10, 1],
];

function cell(name: string, title = 'P'): Skycell {
    return {
        name,
        corners: CORNERS,
        programs: [{ id: 7, title }],
        filters: [{ filter: 'F158', fileSetName: `${name}_f158`, program: 7, exposureTime: 100 }],
    };
}

const count = (sql: string, table: string) => sql.split(`INSERT INTO ${table} `).length - 1;

test('seedSql doubles single quotes', () => {
    expect(seedSql([cell('a', "Sagittarius' arm")])).toContain("'Sagittarius'' arm'");
});

test('seedSql writes one skycell row with its hp and corners JSON', () => {
    const sql = seedSql([cell('a')]);
    expect(sql).toContain(`('a', ${skycellHp(CORNERS)}, '${JSON.stringify(CORNERS)}')`);
});

test('seedSql batches 1,001 skycells into 3 skycell INSERTs', () => {
    const cells = Array.from({ length: 1001 }, (_, i) => cell(`c${i}`));
    expect(count(seedSql(cells), 'skycell')).toBe(3);
});
