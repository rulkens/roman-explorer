import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import { runSaga } from 'redux-saga';
import { afterEach, expect, test, vi } from 'vitest';
import { getSkycellCache } from '../../src/resources/skycellCache';
import { fetchMissingSaga } from '../../src/sagas/fetchSkycellsSaga';
import {
    skycellsFailed,
    skycellsMerged,
    skycellsRequested,
    skycellsTooWide,
} from '../../src/store/skycells/skycellsSlice';

const cell = (name: string): Skycell => ({ name, corners: [], programs: [], filters: [] });

async function run(ranges: [number, number][]) {
    const dispatched: unknown[] = [];
    await runSaga({ dispatch: (a) => dispatched.push(a) }, fetchMissingSaga, ranges).toPromise();
    return dispatched;
}

afterEach(() => vi.unstubAllGlobals());

test('fetchMissingSaga merges the answer and reports its count', async () => {
    const cells = [cell('a'), cell('b')];
    const urls: string[] = [];
    vi.stubGlobal('fetch', async (url: string) => {
        urls.push(url);
        return { ok: true, json: async () => ({ skycells: cells }) };
    });
    expect(await run([[100, 103]])).toEqual([skycellsRequested(), skycellsMerged({ count: 2 })]);
    expect(urls).toEqual(['/api/skycells?hp=100-103']);
    expect(getSkycellCache().byName.get('a')).toBe(cells[0]);
    expect(getSkycellCache().fetchedRanges).toContainEqual([100, 103]);
});

test('fetchMissingSaga reports tooWide and merges nothing', async () => {
    const before = getSkycellCache().fetchedRanges.length;
    vi.stubGlobal('fetch', async () => ({ ok: true, json: async () => ({ tooWide: true }) }));
    expect(await run([[200, 900]])).toEqual([skycellsRequested(), skycellsTooWide()]);
    expect(getSkycellCache().fetchedRanges.length).toBe(before);
});

test('fetchMissingSaga skips ranges already fetched and says nothing', async () => {
    vi.stubGlobal('fetch', () => {
        throw new Error('should not fetch');
    });
    expect(await run([[100, 101]])).toEqual([]);
});

test('fetchMissingSaga reports a failure naming the dev commands', async () => {
    vi.stubGlobal('fetch', async () => ({ ok: false, status: 500 }));
    const [, failed] = (await run([[300, 301]])) as ReturnType<typeof skycellsFailed>[];
    expect(failed.type).toBe(skycellsFailed.type);
    expect(failed.payload.message).toContain('npm run dev:api');
    expect(failed.payload.message).toContain('npm run seed');
});
