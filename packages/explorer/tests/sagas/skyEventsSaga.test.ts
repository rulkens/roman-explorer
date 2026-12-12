import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import { runSaga } from 'redux-saga';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { Selection } from '../../src/@types/selection/Selection';
import type { SkyAdapter } from '../../src/@types/sky/SkyAdapter';
import type { SkyEvent } from '../../src/@types/sky/SkyEvent';
import type { SkyPolygon } from '../../src/@types/sky/SkyPolygon';
import { createSkycellCache } from '../../src/services/skycellCache/skycellCache';
import { skyEventsSaga } from '../../src/store/@global/sagas/skyEventsSaga';
import { selectionChanged, selectionCleared } from '../../src/store/selection/actions';
import { viewMoved, viewSettled } from '../../src/store/sky/actions';
import {
    coverageFailed,
    skycellsCancelled,
    skycellsFailed,
    skycellsMerged,
    skycellsRequested,
    skycellsTooWide,
} from '../../src/store/skycells/actions';
import { resolveSelection } from '../../src/utils/selection/resolveSelection';

const cell: Skycell = {
    name: 'c',
    corners: [
        [10, 20],
        [10.07, 20],
        [10.07, 20.07],
        [10, 20.07],
    ],
    programs: [],
    filters: [],
};
const box = (ra: number): SkyPolygon => [
    [ra - 0.2, 19.9],
    [ra + 0.2, 19.9],
    [ra + 0.2, 20.2],
    [ra - 0.2, 20.2],
];

let emit: (e: SkyEvent) => void;
let showCoverage: () => Promise<void>;
let state: {
    selection: { current: Selection };
    skycells: { area: { status: string }; view: { status: string } };
    sky: { viewSettled: boolean };
};
let dispatched: { type: string; payload?: unknown }[];

let skycellCache = createSkycellCache();

function start() {
    const adapter = {
        subscribe: (listener: (e: SkyEvent) => void) => {
            emit = listener;
            return () => {};
        },
        showCoverage: () => showCoverage(),
        getView: () => ({ center: [10, 20], radius: 1, fovDeg: 1, rotationDeg: 0 }),
        setCoverageOpacity: () => {},
    } as unknown as SkyAdapter;
    const task = runSaga(
        {
            dispatch: (a) => dispatched.push(a as never),
            getState: () => state,
            context: { skyAdapter: adapter, skycellCache },
        },
        skyEventsSaga,
    );
    return task;
}
const until = async (done: () => boolean) => {
    for (let i = 0; i < 50 && !done(); i++) await new Promise((r) => setTimeout(r, 0));
    expect(done()).toBe(true);
};
const has = (type: string) => dispatched.some((a) => a.type === type);
const count = (type: string) => dispatched.filter((a) => a.type === type).length;

beforeEach(() => {
    skycellCache = createSkycellCache();
    state = {
        selection: { current: { kind: 'none' } },
        skycells: { area: { status: 'ready' }, view: { status: 'idle' } },
        sky: { viewSettled: true },
    };
    dispatched = [];
    showCoverage = async () => {};
});
afterEach(() => vi.unstubAllGlobals());

test('a box drawn while zoomed out is fetched, then resolves to its skycells', async () => {
    vi.stubGlobal('fetch', async () => ({ ok: true, json: async () => ({ skycells: [cell] }) }));
    const task = start();
    emit({ kind: 'area', polygon: box(10.03) });
    await until(() => has(skycellsMerged.type));
    expect(dispatched.map((a) => a.type)).toEqual(
        expect.arrayContaining([
            selectionChanged.type,
            skycellsRequested.type,
            skycellsMerged.type,
        ]),
    );
    const selection = { kind: 'area', polygon: box(10.03) } as const;
    expect(resolveSelection(selection, skycellCache, false)).toEqual([cell]);
    task.cancel();
});

test('a box the API calls too wide reports it on the area stream', async () => {
    vi.stubGlobal('fetch', async () => ({ ok: true, json: async () => ({ tooWide: true }) }));
    const task = start();
    emit({ kind: 'area', polygon: box(50) });
    await until(() => has(skycellsTooWide.type));
    expect(dispatched.find((a) => a.type === skycellsTooWide.type)?.payload).toBe('area');
    task.cancel();
});

test('a new box cancels the previous box fetch', async () => {
    vi.stubGlobal(
        'fetch',
        (_url: string, init: { signal: AbortSignal }) => new Promise(() => init.signal),
    );
    const task = start();
    emit({ kind: 'area', polygon: box(60) });
    await until(() => has(skycellsRequested.type));
    emit({ kind: 'area', polygon: box(70) });
    await until(() => has(skycellsCancelled.type));
    expect(dispatched.find((a) => a.type === skycellsCancelled.type)?.payload).toBe('area');
    task.cancel();
});

test('an unseeded API answer shows the setup hint on the area stream', async () => {
    vi.stubGlobal('fetch', async () => ({ ok: false, status: 503 }));
    const task = start();
    emit({ kind: 'area', polygon: box(80) });
    await until(() => has(skycellsFailed.type));
    const failed = dispatched.find((a) => a.type === skycellsFailed.type);
    expect(failed?.payload).toMatchObject({ target: 'area' });
    expect(JSON.stringify(failed?.payload)).toContain('npm run seed');
    task.cancel();
});

test('a missing coverage file reports a coverage error naming build-index', async () => {
    showCoverage = async () => {
        throw new Error('not json');
    };
    const task = start();
    await until(() => has(coverageFailed.type));
    expect(JSON.stringify(dispatched.find((a) => a.type === coverageFailed.type))).toContain(
        'npm run build-index',
    );
    task.cancel();
});

const lastSelection = () =>
    dispatched.filter((a) => a.type === selectionChanged.type).at(-1)?.payload;

test('a click selects one skycell; shift-click from an area adds to the area cells; shift-click off the last gives none', async () => {
    skycellCache.byName.set(cell.name, cell);
    const task = start();
    emit({ kind: 'click', skycell: 'x', additive: false });
    await until(() => has(selectionChanged.type));
    expect(lastSelection()).toEqual({ kind: 'skycells', names: ['x'] });

    state.selection.current = { kind: 'area', polygon: box(10.03) };
    emit({ kind: 'click', skycell: 'x', additive: true });
    await until(() => count(selectionChanged.type) === 2);
    expect(lastSelection()).toEqual({ kind: 'skycells', names: ['c', 'x'] });

    state.selection.current = { kind: 'skycells', names: ['x'] };
    emit({ kind: 'click', skycell: 'x', additive: true });
    await until(() => has(selectionCleared.type));
    expect(count(selectionChanged.type)).toBe(2);
    task.cancel();
});

const view = (radius: number): SkyEvent => ({
    kind: 'view',
    center: [10, 20],
    radius,
    fovDeg: radius,
    rotationDeg: 0,
});

test('a pan dispatches viewMoved once, on the settled to moving edge', async () => {
    const task = start();
    emit(view(1));
    await until(() => has(viewMoved.type));
    state.sky.viewSettled = false;
    emit(view(1));
    emit(view(0.9));
    await new Promise((r) => setTimeout(r, 10));
    expect(count(viewMoved.type)).toBe(1);
    task.cancel();
});

test('zoomed out, view events dispatch nothing while the view is already settled', async () => {
    const task = start();
    emit(view(50));
    emit(view(60));
    await new Promise((r) => setTimeout(r, 10));
    expect(has(viewSettled.type)).toBe(false);
    expect(has(viewMoved.type)).toBe(false);

    state.sky.viewSettled = false; // a move that began zoomed in and zoomed out
    emit(view(70));
    await until(() => has(viewSettled.type));
    task.cancel();
});

test('a click while a box fetch is in flight cancels it, so its late verdict cannot reach the click', async () => {
    vi.stubGlobal(
        'fetch',
        (_url: string, init: { signal: AbortSignal }) => new Promise(() => init.signal),
    );
    const task = start();
    emit({ kind: 'area', polygon: box(60) });
    await until(() => has(skycellsRequested.type));
    emit({ kind: 'click', skycell: 'x', additive: false });
    await until(() => has(skycellsCancelled.type));
    expect(dispatched.find((a) => a.type === skycellsCancelled.type)?.payload).toBe('area');
    task.cancel();
});
