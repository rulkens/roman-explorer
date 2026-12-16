import type { ChunkKey } from '@roman-explorer/data/@types/levels/ChunkKey';
import type { CoaddRef } from '@roman-explorer/data/@types/levels/CoaddRef';
import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';
import { IDLE_BUILD } from '@roman-explorer/data/devServer/levels.constants';
import { runSaga, stdChannel } from 'redux-saga';
import { expect, test, vi } from 'vitest';
import type { ResidentChunks } from '../../src/@types/levels/ResidentChunks';
import type { OverlayScene } from '../../src/@types/overlay/OverlayScene';
import type { OverlayView } from '../../src/@types/overlay/OverlayView';
import type { OkMosaicPlan } from '../../src/@types/mosaic/OkMosaicPlan';
import type { ProcessingRecipe } from '@roman-explorer/shared/@types/processingRecipe/ProcessingRecipe';
import type { BuildsState } from '../../src/@types/store/slices/BuildsState';
import { buildArrived } from '../../src/store/builds/actions';
import { BUILDS_INITIAL_STATE } from '../../src/store/builds/builds.constants';
import { mosaicProgress } from '../../src/store/mosaic/actions';
import { MOSAIC_INITIAL_STATE } from '../../src/store/mosaic/mosaic.constants';
import { stepPatched } from '../../src/store/processingRecipe/actions';
import { PROCESSING_RECIPE_INITIAL_STATE } from '../../src/store/processingRecipe/processingRecipe.constants';
import { streamLevelsSaga } from '../../src/store/mosaic/mosaicSaga/streamLevelsSaga';
import { SELECTION_INITIAL_STATE } from '../../src/store/selection/selection.constants';
import { SKYCELLS_INITIAL_STATE } from '../../src/store/skycells/skycells.constants';
import { createSkycellCache } from '../../src/services/skycellCache/skycellCache';
import { viewSettled } from '../../src/store/sky/actions';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

// Three resident chunks fill the GPU, so one more arrival has to evict.
vi.mock('../../src/store/mosaic/mosaicSaga.constants', async (importOriginal) => ({
    ...(await importOriginal<object>()),
    RESIDENT_CHUNK_LIMIT: 3,
}));

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

type Call = {
    kind: 'manifest' | 'edges' | 'chunk';
    coadd: CoaddRef;
    key?: ChunkKey;
    signal: AbortSignal;
    resolve: (value: unknown) => void;
    settled: boolean;
};

const PIXEL_DEG = 1e-4;
const FILTERS = ['F062', 'F087', 'F106', 'F129'] as const;
// A coadd 20° east of the others: never on screen with them.
const FAR_FILTER = 'F184';
const FAR_RA = 30;
const coaddOf = (filter: string): CoaddRef => ({
    program: 1,
    fileSetName: `r00001_p_v1_cell_${filter.toLowerCase()}`,
});
const isFar = (coadd: CoaddRef) => coadd.fileSetName === coaddOf(FAR_FILTER).fileSetName;
const manifestOf = (coadd: CoaddRef): LevelManifest =>
    ({
        coadd,
        corePx: 4800,
        chunkPx: 600,
        levels: 6,
        wcs: {
            crval: [isFar(coadd) ? FAR_RA : 10, 20],
            crpix: [2399.5, 2399.5],
            cd: [-PIXEL_DEG, 0, 0, PIXEL_DEG],
        },
    }) as unknown as LevelManifest;

// fov 1° over 1000 px: a device pixel is 1e-3°, so levels 5…3 are wanted, one chunk each per coadd.
const centred: OverlayView = {
    centre: [10, 20],
    fovDeg: 1,
    rotationDeg: 0,
    size: [1000, 500],
    dpr: 1,
};

// Nothing to build: every manifest takes the shared lane.
const PLAN: OkMosaicPlan = { status: 'ok', coldBuildLevel: 0, tiles: [], striped: [], toBuild: [] };

const onFar: OverlayView = { ...centred, centre: [FAR_RA, 20] };

function start(
    filterCount: number,
    {
        far = false,
        spread = false,
        initialView = centred,
        mosaic = MOSAIC_INITIAL_STATE,
        resident = { ids: [] } as ResidentChunks,
        processingRecipe = PROCESSING_RECIPE_INITIAL_STATE.current,
    } = {},
) {
    // The store the saga selects from; a test swaps `processingRecipe.current` or `builds` before it puts their action.
    const state = {
        builds: BUILDS_INITIAL_STATE as BuildsState,
        mosaic,
        processingRecipe: { current: processingRecipe },
        selection: SELECTION_INITIAL_STATE,
        skycells: SKYCELLS_INITIAL_STATE,
    };
    const dispatched: unknown[] = [];
    const calls: Call[] = [];
    const record =
        (kind: Call['kind']) =>
        (coadd: CoaddRef, ...rest: unknown[]) =>
            new Promise((resolve) => {
                const signal = rest.at(-1) as AbortSignal;
                const key = kind === 'chunk' ? (rest[0] as ChunkKey) : undefined;
                const call: Call = { kind, coadd, key, signal, settled: false, resolve };
                call.resolve = (value) => {
                    call.settled = true;
                    resolve(value);
                };
                calls.push(call);
            });
    const levelSource = {
        manifest: record('manifest'),
        edges: record('edges'),
        chunk: record('chunk'),
    };
    const view = { current: initialView };
    const filters = [...FILTERS.slice(0, filterCount), ...(far ? [FAR_FILTER] : [])];
    const overlay = { setScene: vi.fn(), uploadLevel: vi.fn(), evict: vi.fn() };
    const coaddsOf = (of: string[]) =>
        of.map((filter) => ({ filter, ref: coaddOf(filter), manifest: null }));
    // Spread: each coadd in a cell of its own, 5° further east than the last.
    const scene: OverlayScene = {
        cells: spread
            ? filters.map((filter, i) => ({
                  name: filter,
                  corners: [[10 + 5 * i, 20] as Vec2],
                  coadds: coaddsOf([filter]),
              }))
            : [{ name: 'cell', corners: [], coadds: coaddsOf(filters) }],
    };
    const channel = stdChannel();
    const task = runSaga(
        {
            channel,
            dispatch: (action: unknown) => void dispatched.push(action),
            // A fresh root per read, as the store gives after each change: memoized selectors key on it.
            getState: () => ({ ...state }),
            context: {
                levelSource,
                mosaicOverlay: overlay,
                skycellCache: createSkycellCache(),
                skyAdapter: { overlayHost: { readView: () => view.current } },
            },
        },
        streamLevelsSaga,
        scene,
        resident,
        { byFileSet: {} },
        PLAN,
    );
    const open = (kind: Call['kind']) =>
        calls.filter((c) => c.kind === kind && !c.settled && !c.signal.aborted);
    return { calls, open, view, channel, task, overlay, dispatched, state };
}

const answer = (call: Call) =>
    call.resolve(
        call.kind === 'manifest'
            ? manifestOf(call.coadd)
            : call.kind === 'edges'
              ? { width: 1, height: 1, data: new Float32Array(1) }
              : { key: call.key, width: 1, height: 1, gutter: 1, data: new Float32Array(1) },
    );

test('never more than 2 manifests and 4 chunks in flight', async () => {
    const { calls, open, task } = start(4);
    let peakChunks = 0;
    await tick();
    for (let step = 0; step < 40 && open('manifest').length + open('chunk').length > 0; step++) {
        expect(open('manifest').length + open('edges').length).toBeLessThanOrEqual(2);
        expect(open('chunk').length).toBeLessThanOrEqual(4);
        peakChunks = Math.max(peakChunks, open('chunk').length);
        answer(calls.find((c) => !c.settled && !c.signal.aborted)!);
        await tick();
    }
    expect(peakChunks).toBe(4);
    // Every coadd's three coarse chunks were asked for once.
    expect(calls.filter((c) => c.kind === 'chunk')).toHaveLength(12);
    task.cancel();
});

test("a coadd's chunks wait for its manifest", async () => {
    const { calls, open, task } = start(2);
    await tick();
    const [first, second] = open('manifest');
    answer(first);
    await tick();
    const asked = () => new Set(calls.filter((c) => c.kind === 'chunk').map((c) => c.coadd));
    expect(asked()).toEqual(new Set([first.coadd]));
    answer(second);
    await tick();
    for (const chunk of open('chunk').filter((c) => c.coadd === first.coadd)) answer(chunk);
    await tick();
    expect(asked()).toEqual(new Set([first.coadd, second.coadd]));
    task.cancel();
});

test('a chunk scrolled out of view is aborted', async () => {
    const { open, view, channel, task } = start(1);
    await tick();
    answer(open('manifest')[0]);
    await tick();
    const inFlight = open('chunk');
    expect(inFlight.length).toBeGreaterThan(0);

    view.current = { ...centred, centre: [60, 20] };
    channel.put(viewSettled());
    await tick();

    expect(inFlight.every((c) => c.signal.aborted)).toBe(true);
    expect(open('chunk')).toEqual([]);
    task.cancel();
});

test('a settled view aborts an in-flight manifest that fell out of its lane and asks the nearest instead', async () => {
    const { open, view, channel, task } = start(3, { spread: true });
    await tick();
    const filtersOf = (calls: Call[]) => calls.map((c) => c.coadd.fileSetName.slice(-4));
    expect(filtersOf(open('manifest'))).toEqual(['f062', 'f087']);

    view.current = { ...centred, centre: [20, 20] };
    channel.put(viewSettled());
    await tick();
    expect(filtersOf(open('manifest')).sort()).toEqual(['f087', 'f106']);
    task.cancel();
});

test('a chunk arriving mid-pan never evicts one visible in the live view', async () => {
    const { open, view, channel, task, overlay } = start(1, { far: true, initialView: onFar });
    await tick();
    open('manifest').forEach(answer);
    await tick();
    const farChunks = open('chunk');
    expect(farChunks.every((c) => isFar(c.coadd))).toBe(true);
    farChunks.forEach(answer);
    await tick();

    // Settle on the near coadd, then pan back to the far one without a settle.
    view.current = centred;
    channel.put(viewSettled());
    await tick();
    view.current = onFar;
    answer(open('chunk')[0]);
    await tick();

    const evicted = overlay.evict.mock.calls.flatMap(([keys]) => keys as ChunkKey[]);
    expect(evicted.filter((key) => key.fileSetName === coaddOf(FAR_FILTER).fileSetName)).toEqual(
        [],
    );
    task.cancel();
});

test('an overlay that throws on upload counts a failure and the stream goes on', async () => {
    const { open, task, overlay } = start(1);
    overlay.uploadLevel.mockImplementationOnce(() => {
        throw new Error('device lost');
    });
    await tick();
    answer(open('manifest')[0]);
    await tick();
    const [first, ...rest] = open('chunk');
    answer(first);
    await tick();
    expect(rest.every((c) => !c.signal.aborted)).toBe(true);
    rest.forEach(answer);
    await tick();
    expect(overlay.uploadLevel).toHaveBeenCalledTimes(3);
    task.cancel();
});

test('a run counts from zero, whatever the last run left in the slice', async () => {
    // The last run finished 4 tiles, one failed.
    const mosaic = { ...MOSAIC_INITIAL_STATE, done: 4, total: 4, failed: 1 };
    const { open, task, dispatched } = start(1, { mosaic });
    await tick();
    answer(open('manifest')[0]);
    await tick();
    answer(open('chunk')[0]);
    await tick();

    const progress = dispatched.filter(mosaicProgress.match).map(({ payload }) => payload);
    expect(progress[0]).toMatchObject({ done: 0, failed: 0 });
    // The manifest and the chunk.
    expect(progress.at(-1)).toMatchObject({ done: 2, failed: 0 });
    task.cancel();
});

test('a cold build reports its total before any chunk arrives', async () => {
    // The manifests poll through a cold build that answers nothing yet.
    const { open, task, dispatched } = start(2);
    const progress = () => dispatched.filter(mosaicProgress.match).map(({ payload }) => payload);
    await tick();
    expect(progress().at(-1)).toEqual({ done: 0, total: 2, failed: 0 });

    answer(open('manifest')[0]);
    await tick();
    // Wanted now: the other manifest, this coadd's edges and its three coarse chunks.
    expect(progress().at(-1)).toEqual({ done: 1, total: 6, failed: 0 });
    task.cancel();
});

test('a chunk from the previous run is neither refetched nor left uncounted', async () => {
    // Run 1 uploads the far coadd's three coarse chunks; the overlay keeps them, the far coadd stays in the scene.
    const resident: ResidentChunks = { ids: [] };
    const first = start(0, { far: true, initialView: onFar, resident });
    await tick();
    first.open('manifest').forEach(answer);
    await tick();
    first.open('chunk').forEach(answer);
    await tick();
    first.task.cancel();

    const second = start(1, { far: true, initialView: onFar, resident });
    await tick();
    second.open('manifest').forEach(answer);
    await tick();
    expect(second.calls.filter((c) => c.kind === 'chunk' && isFar(c.coadd))).toEqual([]);

    // Pan to the near coadd: its three chunks push the far ones, now off screen, past the limit of 3.
    second.view.current = centred;
    second.channel.put(viewSettled());
    await tick();
    second.open('chunk').forEach(answer);
    await tick();
    const evicted = second.overlay.evict.mock.calls.flatMap(([keys]) => keys as ChunkKey[]);
    expect(evicted.map((key) => key.fileSetName)).toEqual(
        Array(3).fill(coaddOf(FAR_FILTER).fileSetName),
    );
    second.task.cancel();
});

test('a contrast edit re-wants nothing; a radius change re-wants the base view', async () => {
    // 0.45° north of the coadd at fov 0.05°: off screen, and 3σ of a 20″ radius does not reach it; 3σ of 120″ does.
    const withContrast = (radius: number, compress: number): ProcessingRecipe => ({
        ...PROCESSING_RECIPE_INITIAL_STATE.current,
        steps: PROCESSING_RECIPE_INITIAL_STATE.current.steps.map((s) =>
            s.kind === 'localContrast'
                ? { kind: 'localContrast', radius, compress, knee: 0.25, detail: 1, enabled: true }
                : s,
        ),
    });
    const { calls, open, channel, task, state } = start(1, {
        initialView: { ...centred, centre: [10, 20.45], fovDeg: 0.05 },
        processingRecipe: withContrast(20, 0.5),
    });
    const chunkCalls = () => calls.filter((c) => c.kind === 'chunk');
    await tick();
    answer(open('manifest')[0]);
    await tick();
    expect(chunkCalls()).toEqual([]);

    state.processingRecipe.current = withContrast(20, 0.8);
    channel.put(stepPatched({ kind: 'localContrast', patch: { compress: 0.8 } }));
    await tick();
    expect(chunkCalls()).toEqual([]);

    state.processingRecipe.current = withContrast(120, 0.8);
    channel.put(stepPatched({ kind: 'localContrast', patch: { radius: 120 } }));
    await tick();
    expect(chunkCalls().map((c) => c.key)).toEqual([
        { fileSetName: coaddOf('F062').fileSetName, level: 5, cx: 0, cy: 0 },
    ]);
    task.cancel();
});

test("a nebula trim over an off local contrast step fetches the base view's chunks", async () => {
    // Spread hues has no local contrast step. The coarse chunks' disc is 0.339° about the coadd's centre and the
    // screen's 0.028° (fov 0.05°, 2:1): 0.385° north misses them by 0.018°. The identity's 20″ base view is
    // 64 base px of 20″/4 a side (3σ = 60″ padding, rounded up), a 0.063° disc, so it reaches them.
    const { calls, open, channel, task, state } = start(1, {
        initialView: { ...centred, centre: [10, 20.385], fovDeg: 0.05 },
    });
    const chunkCalls = () => calls.filter((c) => c.kind === 'chunk');
    await tick();
    answer(open('manifest')[0]);
    await tick();
    expect(chunkCalls()).toEqual([]);

    const current = state.processingRecipe.current;
    state.processingRecipe.current = {
        ...current,
        steps: current.steps.map((s) => (s.kind === 'look' ? { ...s, nebula: 1 } : s)),
    };
    channel.put(stepPatched({ kind: 'look', patch: { nebula: 1 } }));
    await tick();
    // A 5″ base pixel is 13.9 coadd px: down to level 3, where the coadd is still one chunk.
    const key = (level: number) => ({
        fileSetName: coaddOf('F062').fileSetName,
        level,
        cx: 0,
        cy: 0,
    });
    expect(chunkCalls().map((c) => c.key)).toEqual([key(5), key(4), key(3)]);
    task.cancel();
});

test('a chunk both views want is asked for once', async () => {
    const processingRecipe: ProcessingRecipe = {
        ...PROCESSING_RECIPE_INITIAL_STATE.current,
        steps: PROCESSING_RECIPE_INITIAL_STATE.current.steps.map((s) =>
            s.kind === 'localContrast' ? { ...s, radius: 20, compress: 0.5, enabled: true } : s,
        ),
    };
    const { calls, open, task } = start(1, { processingRecipe });
    await tick();
    answer(open('manifest')[0]);
    await tick();
    for (let step = 0; step < 10 && open('chunk').length > 0; step++) {
        open('chunk').forEach(answer);
        await tick();
    }
    const asked = calls.filter((c) => c.kind === 'chunk').map((c) => JSON.stringify(c.key));
    // The base view's coarse chunks are the screen's: the three coarse chunks, once each.
    expect(asked).toHaveLength(3);
    expect(new Set(asked).size).toBe(3);
    task.cancel();
});

test("a coadd the server starts building keeps one chunk poll and leaves the chunk lane to the next coadd's", async () => {
    const { open, channel, task, state } = start(2);
    await tick();
    open('manifest').forEach(answer);
    await tick();
    const [building, next] = [coaddOf('F062'), coaddOf('F087')];
    const chunksOf = (coadd: CoaddRef) =>
        open('chunk').filter((c) => c.coadd.fileSetName === coadd.fileSetName);
    expect(chunksOf(building)).toHaveLength(3);

    const build = { fileSetName: building.fileSetName, ...IDLE_BUILD, phase: 'queued' as const };
    state.builds = { [building.fileSetName]: build };
    channel.put(buildArrived(build));
    await tick();
    // One request in flight for it, whatever its kind: here its edges, first in line.
    const inFlight = [...open('edges'), ...open('chunk')];
    expect(inFlight.filter((c) => c.coadd.fileSetName === building.fileSetName)).toHaveLength(1);
    expect(chunksOf(next).map((c) => c.key?.level)).toEqual([5, 4, 3]);
    task.cancel();
});
