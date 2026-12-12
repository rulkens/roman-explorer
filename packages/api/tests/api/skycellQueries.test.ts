import { expect, test } from 'vitest';
import { MAX_RANGES, ROW_CAP } from '../../src/api.constants';
import { skycellQueries } from '../../src/utils/skycellQueries';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

test('skycellQueries inlines the ranges and stops every name read at the cap', () => {
    const q = skycellQueries([
        [0, 3],
        [10, 12],
    ]);
    expect(q.cells).toContain('(hp BETWEEN 0 AND 3 OR hp BETWEEN 10 AND 12)');
    expect(q.cells).toContain(`LIMIT ${ROW_CAP + 1}`);
    expect(q.coadds).toContain(`LIMIT ${ROW_CAP + 1})`);
    expect(q.programs).toContain(`LIMIT ${ROW_CAP + 1})`);
});

test('skycellQueries nests MAX_RANGES ranges far under the 100-deep expression limit D1 enforces', () => {
    const ranges = Array.from({ length: MAX_RANGES }, (_, i): Vec2 => [i * 10, i * 10 + 5]);
    const { cells } = skycellQueries(ranges);
    let depth = 0;
    let deepest = 0;
    for (const c of cells) {
        if (c === '(') deepest = Math.max(deepest, ++depth);
        else if (c === ')') depth--;
    }
    expect(deepest).toBeLessThan(20);
});
