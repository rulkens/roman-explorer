import { ROW_CAP } from '../api.constants';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { SkycellQueries } from '../@types/SkycellQueries';

/**
 * `a OR b OR c …` as a balanced tree of parentheses. SQLite parses a flat chain left-deep, and D1
 * refuses an expression tree deeper than 100 ("Expression tree is too large"), which a chain of
 * about 60 ranges already exceeds; a balanced tree of 128 is 8 deep.
 */
function orBalanced(terms: string[]): string {
    if (terms.length === 1) return terms[0];
    const half = Math.ceil(terms.length / 2);
    return `(${orBalanced(terms.slice(0, half))} OR ${orBalanced(terms.slice(half))})`;
}

/**
 * The four reads of one /api/skycells request, run as one batch. The ranges are validated
 * integers (`parseHpRanges`) and inlined, because D1 allows only 100 bound parameters. Both
 * reads of names stop at ROW_CAP + 1: past the cap the answer is `tooWide` and the rest is
 * thrown away, so a whole-sky request must not read every coadd.
 */
export function skycellQueries(ranges: Vec2[]): SkycellQueries {
    const inRanges = orBalanced(ranges.map(([a, b]) => `hp BETWEEN ${a} AND ${b}`));
    const names = `SELECT name FROM skycell WHERE ${inRanges} LIMIT ${ROW_CAP + 1}`;
    return {
        seeded: 'SELECT 1 AS seeded FROM skycell LIMIT 1',
        cells: `SELECT name, corners FROM skycell WHERE ${inRanges} LIMIT ${ROW_CAP + 1}`,
        coadds: `SELECT skycell, filter, file_set_name, program, exposure_time, has_preview FROM coadd WHERE skycell IN (${names})`,
        programs: `SELECT sp.skycell AS skycell, p.id AS id, p.title AS title FROM skycell_program sp JOIN program p ON p.id = sp.program WHERE sp.skycell IN (${names})`,
    };
}
