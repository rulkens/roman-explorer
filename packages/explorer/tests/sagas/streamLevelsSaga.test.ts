import type { ChunkKey } from '@roman-explorer/data/@types/levels/ChunkKey';
import type { CoaddRef } from '@roman-explorer/data/@types/levels/CoaddRef';
import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';
import { runSaga, stdChannel } from 'redux-saga';
import { expect, test, vi } from 'vitest';
import type { OverlayScene } from '../../src/@types/overlay/OverlayScene';
import type { OverlayView } from '../../src/@types/overlay/OverlayView';
import { streamLevelsSaga } from '../../src/store/mosaic/mosaicSaga/streamLevelsSaga';
import { viewSettled } from '../../src/store/sky/actions';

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
const coaddOf = (filter: string): CoaddRef => ({
    program: 1,
    fileSetName: `r00001_p_v1_cell_${filter.toLowerCase()}`,
});
const manifestOf = (coadd: CoaddRef): LevelManifest =>
    ({
        coadd,
        corePx: 4800,
        chunkPx: 600,
        levels: 6,
        wcs: { crval: [10, 20], crpix: [2399.5, 2399.5], cd: [-PIXEL_DEG, 0, 0, PIXEL_DEG] },
    }) as unknown as LevelManifest;

// fov 1° over 1000 px: a device pixel is 1e-3°, so levels 5…3 are wanted, one chunk each per coadd.
const centred: OverlayView = {
    centre: [10, 20],
    fovDeg: 1,
    rotationDeg: 0,
    size: [1000, 500],
    dpr: 1,
};

function start(filterCount: number) {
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
    const view = { current: centred };
    const scene: OverlayScene = {
        cells: [
            {
                name: 'cell',
                corners: [],
                coadds: FILTERS.slice(0, filterCount).map((filter) => ({
                    filter,
                    ref: coaddOf(filter),
                    manifest: null,
                })),
            },
        ],
    };
    const channel = stdChannel();
    const task = runSaga(
        {
            channel,
            dispatch: () => {},
            getState: () => ({}),
            context: {
                levelSource,
                mosaicOverlay: { setScene: vi.fn(), uploadLevel: vi.fn(), evict: vi.fn() },
                skyAdapter: { overlayHost: { readView: () => view.current } },
            },
        },
        streamLevelsSaga,
        scene,
    );
    const open = (kind: Call['kind']) =>
        calls.filter((c) => c.kind === kind && !c.settled && !c.signal.aborted);
    return { calls, open, view, channel, task };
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
