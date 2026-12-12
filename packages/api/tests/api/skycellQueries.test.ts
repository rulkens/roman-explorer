import { expect, test } from 'vitest';
import { ROW_CAP } from '../../src/api.constants';
import { skycellQueries } from '../../src/utils/skycellQueries';

test('skycellQueries inlines the ranges and stops every name read at the cap', () => {
    const q = skycellQueries([
        [0, 3],
        [10, 12],
    ]);
    expect(q.cells).toContain('hp BETWEEN 0 AND 3 OR hp BETWEEN 10 AND 12');
    expect(q.cells).toContain(`LIMIT ${ROW_CAP + 1}`);
    expect(q.coadds).toContain(`LIMIT ${ROW_CAP + 1})`);
    expect(q.programs).toContain(`LIMIT ${ROW_CAP + 1})`);
});
