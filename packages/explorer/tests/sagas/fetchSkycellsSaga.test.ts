import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import type { FetchTarget } from '../../src/@types/skycells/FetchTarget';
import { runSaga } from 'redux-saga';
import { afterEach, expect, test, vi } from 'vitest';
import { createSkycellCache } from '../../src/services/skycellCache/skycellCache';
import { fetchMissingSaga } from '../../src/store/skycells/fetchSkycellsSaga';
import {
    skycellsCached,
    skycellsFailed,
    skycellsMerged,
    skycellsRequested,
    skycellsTooWide,
} from '../../src/store/skycells/actions';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

const cell = (name: string): Skycell => ({ name, corners: [], programs: [], filters: [] });

// One cache for the file: the "already fetched" test relies on the first test's merge.
const skycellCache = createSkycellCache();

async function run(ranges: Vec2[], target: FetchTarget = 'view') {
    const dispatched: unknown[] = [];
    await runSaga(
        { dispatch: (a) => dispatched.push(a), context: { skycellCache } },
        fetchMissingSaga,
        ranges,
        target,
    ).toPromise();
    return dispatched;
}

afterEach(() => vi.unstubAllGlobals());

test('fetchMissingSaga merges the answer', async () => {
    const cells = [cell('a'), cell('b')];
    const urls: string[] = [];
    vi.stubGlobal('fetch', async (url: string) => {
        urls.push(url);
        return { ok: true, json: async () => ({ skycells: cells }) };
    });
    expect(await run([[100, 103]])).toEqual([skycellsRequested('view'), skycellsMerged('view')]);
    expect(urls).toEqual(['/api/skycells?hp=100-103']);
    expect(skycellCache.byName.get('a')).toBe(cells[0]);
    expect(skycellCache.fetchedRanges).toContainEqual([100, 103]);
});

test('fetchMissingSaga reports tooWide and merges nothing', async () => {
    const before = skycellCache.fetchedRanges.length;
    vi.stubGlobal('fetch', async () => ({ ok: true, json: async () => ({ tooWide: true }) }));
    expect(await run([[200, 900]])).toEqual([skycellsRequested('view'), skycellsTooWide('view')]);
    expect(skycellCache.fetchedRanges.length).toBe(before);
});

test('fetchMissingSaga settles ranges already fetched to ready without fetching', async () => {
    vi.stubGlobal('fetch', () => {
        throw new Error('should not fetch');
    });
    expect(await run([[100, 101]])).toEqual([skycellsCached('view')]);
});

test('fetchMissingSaga reports a failure naming the dev commands', async () => {
    vi.stubGlobal('fetch', async () => ({ ok: false, status: 500 }));
    const [, failed] = (await run([[300, 301]])) as ReturnType<typeof skycellsFailed>[];
    expect(failed.type).toBe(skycellsFailed.type);
    expect(failed.payload.target).toBe('view');
    expect(failed.payload.message).toContain('npm run dev:api');
    expect(failed.payload.message).toContain('npm run migrate');
    expect(failed.payload.message).toContain('npm run seed');
});
