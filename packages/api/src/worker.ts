import { CACHE_CONTROL, ROW_CAP } from './api.constants';
import type { CoaddRow } from './@types/CoaddRow';
import type { ProgramRow } from './@types/ProgramRow';
import type { SkycellRow } from './@types/SkycellRow';
import type { SkycellsResponse } from './@types/SkycellsResponse';
import { parseHpRanges } from './utils/parseHpRanges';
import { rowsToSkycells } from './utils/rowsToSkycells';

type Env = { INDEX_DB: D1Database };

const json = (body: SkycellsResponse | { error: string }, status = 200) =>
    Response.json(body, {
        status,
        headers: status === 200 ? { 'Cache-Control': CACHE_CONTROL } : {},
    });

export default {
    async fetch(request: Request, env: Env): Promise<Response> {
        const url = new URL(request.url);
        if (url.pathname !== '/api/skycells') return json({ error: 'not found' }, 404);
        const ranges = parseHpRanges(url.searchParams.get('hp'));
        if (!ranges) return json({ error: 'bad hp' }, 400);

        // Inline, not bound: D1 allows 100 bound parameters and the ranges are validated integers.
        const inRanges = ranges.map(([a, b]) => `hp BETWEEN ${a} AND ${b}`).join(' OR ');
        const names = `SELECT name FROM skycell WHERE ${inRanges}`;
        const [cells, coadds, programs] = await env.INDEX_DB.batch([
            env.INDEX_DB.prepare(
                `SELECT name, hp, corners FROM skycell WHERE ${inRanges} LIMIT ${ROW_CAP + 1}`,
            ),
            env.INDEX_DB.prepare(
                `SELECT skycell, filter, file_set_name, program, exposure_time FROM coadd WHERE skycell IN (${names})`,
            ),
            env.INDEX_DB.prepare(
                `SELECT sp.skycell AS skycell, p.id AS id, p.title AS title FROM skycell_program sp JOIN program p ON p.id = sp.program WHERE sp.skycell IN (${names})`,
            ),
        ]);
        if (cells.results.length > ROW_CAP) return json({ tooWide: true });
        return json({
            skycells: rowsToSkycells(
                cells.results as SkycellRow[],
                coadds.results as CoaddRow[],
                programs.results as ProgramRow[],
            ),
        });
    },
};
