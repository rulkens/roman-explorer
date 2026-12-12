import { CACHE_CONTROL, HP_PARAM, ROW_CAP, SKYCELLS_PATH } from './api.constants';
import type { CoaddRow } from './@types/CoaddRow';
import type { Env } from './@types/Env';
import type { ProgramRow } from './@types/ProgramRow';
import type { SkycellRow } from './@types/SkycellRow';
import type { SkycellsResponse } from './@types/SkycellsResponse';
import { parseHpRanges } from './utils/parseHpRanges';
import { rowsToSkycells } from './utils/rowsToSkycells';
import { skycellQueries } from './utils/skycellQueries';
import type { ErrorBody } from './@types/ErrorBody';

const json = (body: SkycellsResponse | ErrorBody, status = 200) =>
    Response.json(body, {
        status,
        headers: status === 200 ? { 'Cache-Control': CACHE_CONTROL } : {},
    });

export default {
    async fetch(request: Request, env: Env): Promise<Response> {
        const url = new URL(request.url);
        if (url.pathname !== SKYCELLS_PATH) return json({ error: 'not found' }, 404);
        const ranges = parseHpRanges(url.searchParams.get(HP_PARAM));
        if (!ranges) return json({ error: 'bad hp' }, 400);

        const q = skycellQueries(ranges);
        const [seeded, cells, coadds, programs] = await env.INDEX_DB.batch([
            env.INDEX_DB.prepare(q.seeded),
            env.INDEX_DB.prepare(q.cells),
            env.INDEX_DB.prepare(q.coadds),
            env.INDEX_DB.prepare(q.programs),
        ]);
        if (seeded.results.length === 0) return json({ error: 'not seeded' }, 503);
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
