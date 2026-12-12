import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import { runSaga } from 'redux-saga';
import { afterEach, expect, test, vi } from 'vitest';
import { getSkycellCache } from '../../src/resources/skycellCache';
import { loadIndexSaga } from '../../src/sagas/loadIndexSaga';
import { skycellsFailed, skycellsMerged } from '../../src/store/skycells/skycellsSlice';

const cell = (name: string): Skycell => ({ name, corners: [], programs: [], filters: [] });

async function run() {
    const dispatched: unknown[] = [];
    await runSaga({ dispatch: (action) => dispatched.push(action) }, loadIndexSaga).toPromise();
    return dispatched;
}

afterEach(() => vi.unstubAllGlobals());

test('loadIndexSaga merges the skycells into the cache and reports its count', async () => {
    const cells = [cell('a'), cell('b')];
    vi.stubGlobal('fetch', async () => ({ ok: true, json: async () => cells }));
    expect(await run()).toEqual([skycellsMerged({ count: 2 })]);
    expect(getSkycellCache().byName.get('a')).toBe(cells[0]);
});

test('loadIndexSaga reports a missing file as skycellsFailed', async () => {
    vi.stubGlobal('fetch', async () => ({ ok: false, status: 404 }));
    const [action] = (await run()) as ReturnType<typeof skycellsFailed>[];
    expect(action.type).toBe(skycellsFailed.type);
    expect(action.payload.message).toContain('build-index');
});
