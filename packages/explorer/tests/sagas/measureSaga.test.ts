import type { LevelImage } from '@roman-explorer/data/@types/levels/LevelImage';
import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';
import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import type { Action } from '@reduxjs/toolkit';
import type { MixLayer } from '@roman-explorer/shared/@types/processingRecipe/MixLayer';
import { runSaga, stdChannel } from 'redux-saga';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { MosaicState } from '../../src/@types/store/MosaicState';
import { createSkycellCache, mergeSkycells } from '../../src/services/skycellCache/skycellCache';
import {
    levelEdgesArrived,
    levelManifestArrived,
    offsetsMeasured,
    planesMeasured,
    statsMeasured,
} from '../../src/store/mosaic/actions';
import { MOSAIC_INITIAL_STATE } from '../../src/store/mosaic/mosaic.constants';
import { measureSaga } from '../../src/store/mosaic/measureSaga';
import { mosaicSlice } from '../../src/store/mosaic/mosaicSlice';
import { mixChanged } from '../../src/store/processingRecipe/actions';
import { selectionChanged } from '../../src/store/selection/actions';
import { manifestAt } from '../levels/seams/seams.helpers';

/** One skycell per coadd name: its F158 coadd is the name, its F062 coadd the name plus `-F062`. */
const cellOf = (name: string): Skycell => ({
    name: `cell-${name}`,
    corners: [],
    programs: [],
    filters: [
        { filter: 'F158', fileSetName: name, program: 1, exposureTime: 100, hasPreview: false },
        {
            filter: 'F062',
            fileSetName: `${name}-F062`,
            program: 1,
            exposureTime: 100,
            hasPreview: false,
        },
    ],
});

/** An edges file of 2-wide, 1-deep blocks in EDGE_SIDES order (xLow, xHigh, yLow, yHigh), each side one value. */
const edgesOf = (xLow: number, xHigh: number): LevelImage => ({
    width: 2,
    height: 4,
    data: new Float32Array([xLow, xLow, xHigh, xHigh, NaN, NaN, NaN, NaN]),
});

/** A coadd's manifest whose histogram and level-0 σ cell say which coadd it is. */
const measured = (name: string, counts: number[], sigma: number): LevelManifest => ({
    ...manifestAt(name, 0, 0),
    histogram: { min: 0, max: 1, counts },
    sigma: { cells: 1, levels: [[sigma]] },
});

/** Every coadd named is cached; `select` makes the named ones the box, `mix` sets the mixed filters (F158 first). */
function start(planned: string[], cached: string[] = planned) {
    const skycellCache = createSkycellCache();
    mergeSkycells(skycellCache, cached.map(cellOf), []);
    let mosaic: MosaicState = MOSAIC_INITIAL_STATE;
    let names = planned.map((n) => `cell-${n}`);
    let layers = [{ filter: 'F158' }];
    const state = () => ({
        mosaic,
        selection: { current: { kind: 'skycells', names } },
        skycells: { area: { status: 'ready' } },
        processingRecipe: { current: { mix: layers } },
    });
    const channel = stdChannel();
    const dispatched: Action[] = [];
    const task = runSaga(
        {
            channel,
            getState: state,
            context: { skycellCache },
            dispatch: (action: Action) => {
                dispatched.push(action);
                mosaic = mosaicSlice.reducer(mosaic, action);
                channel.put(action);
            },
        },
        measureSaga,
    );
    const select = (next: string[]) => {
        names = next.map((n) => `cell-${n}`);
        channel.put(selectionChanged({ kind: 'skycells', names }));
    };
    const mix = (filters: string[]) => {
        layers = filters.map((filter) => ({ filter }));
        channel.put(mixChanged(layers as MixLayer[]));
    };
    return {
        put: (action: Action) => channel.put(action),
        dispatched,
        task,
        select,
        mix,
        mosaic: () => mosaic,
    };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

test('edges for a 3-tile chain dispatch the hand-solved offsets', async () => {
    // A | B | C left to right (B one core step on, C two): median(A - B) = 0.03 and median(B - C) = -0.01 over the
    // shared strips (solveOffsets' chain). D sits on A's low side but is not in the plan, so it must not count.
    const { put, dispatched, task } = start(['A', 'B', 'C']);
    put(levelManifestArrived(manifestAt('A', 0, 0)));
    put(levelManifestArrived(manifestAt('B', -4800, 0)));
    put(levelManifestArrived(manifestAt('C', -9600, 0)));
    put(levelManifestArrived(manifestAt('D', 4800, 0)));
    put(levelEdgesArrived({ fileSetName: 'A', edges: edgesOf(5, 1.03) }));
    put(levelEdgesArrived({ fileSetName: 'B', edges: edgesOf(1, 2) }));
    put(levelEdgesArrived({ fileSetName: 'C', edges: edgesOf(2.01, NaN) }));
    put(levelEdgesArrived({ fileSetName: 'D', edges: edgesOf(NaN, 0) }));
    await vi.advanceTimersByTimeAsync(2000);

    const offsets = dispatched.filter(offsetsMeasured.match).at(-1)!.payload;
    expect(Object.keys(offsets).sort()).toEqual(['A', 'B', 'C']);
    expect(offsets.A).toBeCloseTo(0.016667, 5);
    expect(offsets.B).toBeCloseTo(-0.013333, 5);
    expect(offsets.C).toBeCloseTo(-0.003333, 5);
    task.cancel();
});

test('edges arriving put planesMeasured after offsetsMeasured', async () => {
    // The planes take the offsets out of each coadd's bins, so a consumer that sees planes has the offsets too.
    const { put, dispatched, task } = start(['A', 'B']);
    put(levelManifestArrived(manifestAt('A', 0, 0)));
    put(levelManifestArrived(manifestAt('B', -4800, 0)));
    put(levelEdgesArrived({ fileSetName: 'A', edges: edgesOf(5, 1.03) }));
    put(levelEdgesArrived({ fileSetName: 'B', edges: edgesOf(1, 2) }));
    await vi.advanceTimersByTimeAsync(2000);

    const planes = dispatched.findLastIndex(planesMeasured.match);
    expect(planes).toBeGreaterThan(dispatched.findLastIndex(offsetsMeasured.match));
    expect(dispatched.findLastIndex(offsetsMeasured.match)).toBeGreaterThanOrEqual(0);
    task.cancel();
});

test('GC alone and GC after Carina pool the same stats', async () => {
    const gc = [measured('G1', [1, 2, 3], 0.5), measured('G2', [4, 0, 1], 0.7)];
    const carina = measured('C1', [9, 9, 9], 3);
    const pools = ({ stats, sigmas }: MosaicState) => ({ stats, sigmas });

    const alone = start(['G1', 'G2']);
    for (const manifest of gc) alone.put(levelManifestArrived(manifest));
    await vi.advanceTimersByTimeAsync(2000);
    const carinaAlone = start(['C1']);
    carinaAlone.put(levelManifestArrived(carina));
    await vi.advanceTimersByTimeAsync(2000);

    const visited = start(['C1'], ['C1', 'G1', 'G2']);
    visited.put(levelManifestArrived(carina));
    await vi.advanceTimersByTimeAsync(2000);
    visited.select(['G1', 'G2']);
    // Fetched for Carina before the box moved: no longer the plan's, so never pooled.
    visited.put(levelManifestArrived(carina));
    await vi.advanceTimersByTimeAsync(2000);
    expect(pools(visited.mosaic())).toEqual({ stats: {}, sigmas: {} });
    for (const manifest of gc) visited.put(levelManifestArrived(manifest));
    await vi.advanceTimersByTimeAsync(2000);
    expect(pools(visited.mosaic())).toEqual(pools(alone.mosaic()));
    // A second box over the same skycells has the same area: nothing to drop, nothing re-sent.
    const putsBefore = visited.dispatched.filter(statsMeasured.match).length;
    visited.select(['G1', 'G2']);
    await vi.advanceTimersByTimeAsync(2000);
    expect(pools(visited.mosaic())).toEqual(pools(alone.mosaic()));
    expect(visited.dispatched.filter(statsMeasured.match)).toHaveLength(putsBefore);

    visited.select(['C1']);
    visited.put(levelManifestArrived(carina));
    await vi.advanceTimersByTimeAsync(2000);
    expect(pools(visited.mosaic())).toEqual(pools(carinaAlone.mosaic()));
    for (const { task } of [alone, carinaAlone, visited]) task.cancel();
});

// Balance waits for every mixed filter's stats: a pool dropped with its filter would blink balance off on re-adding.
test('a filter toggled off and on keeps its pool', async () => {
    const { put, mix, mosaic, dispatched, task } = start(['A']);
    mix(['F158', 'F062']);
    put(levelManifestArrived(measured('A', [1, 2, 3], 0.5)));
    put(levelManifestArrived({ ...measured('A-F062', [3, 2, 1], 0.2), filter: 'F062' }));
    await vi.advanceTimersByTimeAsync(2000);
    const pooled = mosaic().stats;
    expect(Object.keys(pooled).sort()).toEqual(['F062', 'F158']);

    const puts = dispatched.filter(statsMeasured.match).length;
    mix(['F158']);
    await vi.advanceTimersByTimeAsync(2000);
    mix(['F158', 'F062']);
    await vi.advanceTimersByTimeAsync(2000);
    expect(mosaic().stats).toEqual(pooled);
    expect(dispatched.filter(statsMeasured.match)).toHaveLength(puts);
    task.cancel();
});

test('a new area drops the old pools without waiting out the throttle', async () => {
    const { put, select, mosaic, task } = start(['C1'], ['C1', 'G1']);
    put(levelManifestArrived(measured('C1', [9, 9, 9], 3)));
    await vi.advanceTimersByTimeAsync(10);
    expect(mosaic().stats.F158).toBeDefined();
    select(['G1']);
    await vi.advanceTimersByTimeAsync(10);
    expect(mosaic().stats).toEqual({});
    task.cancel();
});
