import type { Histogram } from '@roman-explorer/data/@types/levels/Histogram';
import type { LevelImage } from '@roman-explorer/data/@types/levels/LevelImage';
import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import type { Action } from '@reduxjs/toolkit';
import { runSaga, stdChannel } from 'redux-saga';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { MosaicState } from '../../src/@types/store/MosaicState';
import { createSkycellCache, mergeSkycells } from '../../src/services/skycellCache/skycellCache';
import {
    levelEdgesArrived,
    levelManifestArrived,
    offsetsMeasured,
    statsMeasured,
} from '../../src/store/mosaic/actions';
import { MOSAIC_INITIAL_STATE } from '../../src/store/mosaic/mosaic.constants';
import { measureSaga } from '../../src/store/mosaic/measureSaga';
import { mosaicSlice } from '../../src/store/mosaic/mosaicSlice';
import { manifestAt } from '../levels/seams.helpers';

const HISTOGRAM: Histogram = { min: -1, max: 1, counts: [1, 2, 3] };

/** One skycell per coadd name, each carrying only F158, so a mix of F158 plans exactly these coadds. */
const cellOf = (name: string): Skycell => ({
    name: `cell-${name}`,
    corners: [],
    programs: [],
    filters: [{ filter: 'F158', fileSetName: name, program: 1, exposureTime: 100 }],
});

/** An edges file of 2-wide, 1-deep blocks in EDGE_SIDES order (xLow, xHigh, yLow, yHigh), each side one value. */
const edgesOf = (xLow: number, xHigh: number): LevelImage => ({
    width: 2,
    height: 4,
    data: new Float32Array([xLow, xLow, xHigh, xHigh, NaN, NaN, NaN, NaN]),
});

function start(planned: string[]) {
    const skycellCache = createSkycellCache();
    mergeSkycells(skycellCache, planned.map(cellOf), []);
    let mosaic: MosaicState = { ...MOSAIC_INITIAL_STATE, pooled: ['seen'] };
    const state = () => ({
        mosaic,
        selection: { current: { kind: 'skycells', names: planned.map((n) => `cell-${n}`) } },
        skycells: { area: { status: 'ready' } },
        color: { mix: [{ filter: 'F158' }] },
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
    return { put: (action: Action) => channel.put(action), dispatched, task };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

test('a re-seen coadd dispatches nothing new', async () => {
    const { put, dispatched, task } = start([]);
    const manifest = { ...manifestAt('fresh', 0, 0), histogram: HISTOGRAM };
    put(levelManifestArrived({ ...manifestAt('seen', 0, 0), histogram: HISTOGRAM }));
    put(levelManifestArrived(manifest));
    await vi.advanceTimersByTimeAsync(1000);
    put(levelManifestArrived(manifest));
    await vi.advanceTimersByTimeAsync(1000);

    expect(dispatched.filter(statsMeasured.match).map((a) => a.payload)).toEqual([
        { fileSetName: 'fresh', filter: 'F158', histogram: HISTOGRAM },
    ]);
    task.cancel();
});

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
