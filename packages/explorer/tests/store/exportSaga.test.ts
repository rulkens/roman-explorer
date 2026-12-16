import type { ChunkKey } from '@roman-explorer/data/@types/levels/ChunkKey';
import type { CoaddRef } from '@roman-explorer/data/@types/levels/CoaddRef';
import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';
import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import type { Action } from '@reduxjs/toolkit';
import { runSaga, stdChannel } from 'redux-saga';
import { expect, test, vi } from 'vitest';
import type { PixelWindow } from '../../src/@types/overlay/frame/PixelWindow';
import { createSkycellCache, mergeSkycells } from '../../src/services/skycellCache/skycellCache';
import {
    exportCancelRequested,
    exportFinished,
    exportFinishing,
    exportOpening,
    exportPrepared,
    exportProgressed,
    exportRequested,
    exportStarted,
} from '../../src/store/export/actions';
import { EXPORT_INITIAL_STATE } from '../../src/store/export/export.constants';
import { exportSaga } from '../../src/store/export/exportSaga';
import { exportSlice } from '../../src/store/export/exportSlice';
import { MOSAIC_INITIAL_STATE } from '../../src/store/mosaic/mosaic.constants';
import { PROCESSING_RECIPE_INITIAL_STATE } from '../../src/store/processingRecipe/processingRecipe.constants';
import { SKYCELLS_INITIAL_STATE } from '../../src/store/skycells/skycells.constants';

// 4 px tiles, so a 6 × 6 px frame is two bands (4 and 2 rows) of two tiles (4 and 2 px wide).
vi.mock('../../src/utils/mosaic/export/export.constants', async (importOriginal) => ({
    ...(await importOriginal<object>()),
    EXPORT_TILE_PX: 4,
}));

const PIXEL_DEG = 1e-3;
// A box 5.8 × 5.8 px about (10, 0) at L0: the frame rounds it up to 6 × 6 px.
const [HALF_RA, HALF_DEC] = [0.0029, 0.0029];
const [WIDTH, HEIGHT] = [6, 6];
const REF: CoaddRef = { program: 1, fileSetName: 'set_f158' };
const CELL: Skycell = {
    name: 'c1',
    corners: [
        [10 - HALF_RA, -HALF_DEC],
        [10 + HALF_RA, -HALF_DEC],
        [10 + HALF_RA, HALF_DEC],
        [10 - HALF_RA, HALF_DEC],
    ],
    programs: [],
    filters: [
        {
            filter: 'F158',
            program: 1,
            fileSetName: REF.fileSetName,
            exposureTime: 100,
            hasPreview: false,
        },
    ],
};
// An 8 px core over the frame in 2 px chunks: a tile draws several.
const MANIFEST = {
    coadd: REF,
    filter: 'F158',
    corePx: 8,
    chunkPx: 2,
    gutterPx: 0,
    levels: 1,
    wcs: { crval: [10, 0], crpix: [3.5, 3.5], cd: [-PIXEL_DEG, 0, 0, PIXEL_DEG] },
} as unknown as LevelManifest;

const chunkOf = (key: ChunkKey) => ({
    key,
    width: 2,
    height: 2,
    gutter: 0,
    bits: new Uint16Array(4),
    mask: new Uint8Array(4),
});

type FakeFile = { bytes: Uint8Array; counts: Uint8Array; closed: boolean };

/** Frame px (x, y) reads (x + 6y) / 65535 in every channel, so it quantises to x + 6y. */
async function ramp(_scene: unknown, _frame: unknown, { origin, size }: PixelWindow) {
    const [w, h] = size;
    const rgba = new Float32Array(w * h * 4);
    for (let r = 0; r < h; r++)
        for (let c = 0; c < w; c++) {
            const value = (origin[0] + c + WIDTH * (origin[1] + r)) / 65535;
            rgba.fill(value, 4 * (r * w + c), 4 * (r * w + c) + 4);
        }
    return rgba;
}

function start({
    dismiss = false,
    failChunk = false,
    onDispatch = (_action: Action, _put: (action: Action) => void) => {},
} = {}) {
    const skycellCache = createSkycellCache();
    mergeSkycells(skycellCache, [CELL], []);
    const state = {
        selection: { current: { kind: 'skycells', names: ['c1'] } },
        skycells: { ...SKYCELLS_INITIAL_STATE, area: { status: 'ready', error: null } },
        processingRecipe: {
            ...PROCESSING_RECIPE_INITIAL_STATE,
            current: { ...PROCESSING_RECIPE_INITIAL_STATE.current, mix: null },
        },
        mosaic: { ...MOSAIC_INITIAL_STATE, pixelDeg: PIXEL_DEG },
        export: { ...EXPORT_INITIAL_STATE, request: { ...EXPORT_INITIAL_STATE.request, level: 0 } },
    };
    const files = new Map<string, FakeFile>();
    const target = {
        name: 'exports',
        delivery: 'picked',
        open: vi.fn(async (name: string, size: number) => {
            const file: FakeFile = {
                bytes: new Uint8Array(size),
                counts: new Uint8Array(size),
                closed: false,
            };
            files.set(name, file);
            return {
                writeAt: async (offset: number, bytes: Uint8Array) => {
                    file.bytes.set(bytes, offset);
                    for (let i = 0; i < bytes.length; i++) file.counts[offset + i] += 1;
                },
            };
        }),
        finish: vi.fn(async () => {
            for (const file of files.values()) file.closed = true;
            return [...files.keys()];
        }),
        abort: vi.fn(async () => {}),
    };
    const reader = { uploadLevel: vi.fn(), evict: vi.fn(), read: vi.fn(ramp), destroy: vi.fn() };
    const chunk = vi.fn(async (_coadd: CoaddRef, key: ChunkKey, _signal: AbortSignal) =>
        chunkOf(key),
    );
    if (failChunk) chunk.mockRejectedValueOnce(new Error('level 0 not built'));
    const builtManifest = vi.fn(
        async (_coadd: CoaddRef, _level: number, _signal: AbortSignal) => MANIFEST,
    );
    const openTileReader = vi.fn(async () => reader);
    const dispatched: Action[] = [];
    const channel = stdChannel();
    const put = (action: Action) => channel.put(action);
    runSaga(
        {
            channel,
            dispatch: (action: Action) => {
                dispatched.push(action);
                state.export = exportSlice.reducer(state.export, action);
                onDispatch(action, put);
            },
            getState: () => state,
            context: {
                skycellCache,
                levelSource: { builtManifest, chunk },
                exportFiles: { pick: vi.fn(async () => (dismiss ? null : target)) },
                openTileReader,
            },
        },
        exportSaga,
    );
    put(exportRequested());
    return { state, files, target, reader, chunk, builtManifest, openTileReader, dispatched };
}

const ended = (state: { export: { job: { kind: string } } }) =>
    vi.waitFor(() => expect(['done', 'cancelled', 'failed']).toContain(state.export.job.kind));

test('a finished export writes every byte of every file once and closes every sink', async () => {
    const { state, files, reader, chunk, dispatched } = start();
    await ended(state);

    expect(state.export.job.kind).toBe('done');
    // Two bands × two stages (F158, composite) × two tiles.
    expect(dispatched.find(exportStarted.match)?.payload).toEqual({ total: 8, coadds: 1 });
    const opening = dispatched.findIndex(exportOpening.match);
    expect(opening).toBeGreaterThanOrEqual(0);
    expect(opening).toBeLessThan(dispatched.findIndex(exportStarted.match));
    expect(reader.read).toHaveBeenCalledTimes(8);
    expect(chunk).toHaveBeenCalled();
    const last = dispatched.at(-1)!;
    expect(exportFinished.match(last) && last.payload.target).toBe('exports');
    // The target closes (and on a download hands over) between the last tile and done.
    expect(exportFinishing.match(dispatched.at(-2)!)).toBe(true);
    const names = exportFinished.match(last) ? last.payload.files : [];
    expect(names.map((name) => name.replace(/^roman_.*_L0/, ''))).toEqual([
        '_F158.tif',
        '_composite.tif',
        '.jsx',
    ]);
    expect([...files.keys()]).toEqual(names);
    for (const [name, file] of files) {
        expect(
            file.counts.every((n) => n === 1),
            name,
        ).toBe(true);
        expect(file.closed, name).toBe(true);
    }
    // The pixel data ends each TIFF: the ramp's 36 samples, little-endian, one channel then three. A band
    // written at the wrong row, or the last band's 2 rows miscounted, breaks the sequence.
    const samples = (name: string, channels: number) => {
        const { bytes } = files.get(name)!;
        const start = bytes.length - WIDTH * HEIGHT * channels * 2;
        return [...new Uint16Array(bytes.slice(start).buffer)];
    };
    const ramp36 = Array.from({ length: WIDTH * HEIGHT }, (_, n) => n);
    expect(samples(names[0], 1)).toEqual(ramp36);
    expect(samples(names[1], 3)).toEqual(ramp36.flatMap((n) => [n, n, n]));
    expect(reader.destroy).toHaveBeenCalledTimes(1);
});

test('every coadd is built to the export level before the first tile, so progress never drops back', async () => {
    const { state, chunk, builtManifest, dispatched } = start();
    await ended(state);

    expect(builtManifest.mock.calls.map(([ref, level]) => [ref, level])).toEqual([[REF, 0]]);
    const built = builtManifest.mock.invocationCallOrder[0];
    expect(chunk.mock.invocationCallOrder.every((order) => order > built)).toBe(true);
    const prepared = dispatched.findIndex(exportPrepared.match);
    expect(dispatched.find(exportPrepared.match)?.payload).toEqual({ ready: 1 });
    expect(prepared).toBeLessThan(dispatched.findIndex(exportProgressed.match));
});

test('a cancel mid-band aborts the target and destroys the reader', async () => {
    let cancelled = false;
    const { state, files, target, reader, chunk } = start({
        onDispatch: (action, put) => {
            if (!exportProgressed.match(action) || cancelled) return;
            cancelled = true;
            put(exportCancelRequested());
        },
    });
    await ended(state);

    expect(state.export.job.kind).toBe('cancelled');
    expect(target.abort).toHaveBeenCalledTimes(1);
    expect(reader.destroy).toHaveBeenCalledTimes(1);
    expect([...files.values()].some((file) => file.closed)).toBe(false);
    expect(chunk.mock.calls[0][2].aborted).toBe(true);
});

test('a chunk the source cannot deliver fails the export with its reason', async () => {
    const { state, target, chunk } = start({ failChunk: true });
    await ended(state);

    const { job } = state.export;
    expect(job.kind).toBe('failed');
    expect(job.kind === 'failed' && job.message).toContain('level 0 not built');
    expect(target.abort).toHaveBeenCalledTimes(1);
    expect(chunk.mock.calls[0][2].aborted).toBe(true);
});

test('a dismissed picker opens nothing', async () => {
    const { state, target, openTileReader, dispatched } = start({ dismiss: true });
    await ended(state);

    expect(state.export.job.kind).toBe('cancelled');
    expect(dispatched.some(exportOpening.match)).toBe(false);
    expect(target.open).not.toHaveBeenCalled();
    expect(openTileReader).not.toHaveBeenCalled();
});
