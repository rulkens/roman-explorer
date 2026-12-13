import { expect, test } from 'vitest';
import type { Histogram } from '@roman-explorer/data/@types/levels/Histogram';
import {
    gpuStatusChanged,
    mosaicCapped,
    mosaicCleared,
    offsetsMeasured,
    statsMeasured,
} from '../../src/store/mosaic/actions';
import { mosaicSlice } from '../../src/store/mosaic/mosaicSlice';

const { reducer } = mosaicSlice;
const histogram: Histogram = { min: 0, max: 1, counts: [1, 2, 3] };
const coadd = {
    fileSetName: 'r01020_p_v04003001005001_142p27x59y40_f158',
    filter: 'F158',
    histogram,
    sigma: { cells: 1, levels: [[0.5], [null]] },
};

test('a re-seen coadd is not merged twice', () => {
    const once = reducer(undefined, statsMeasured(coadd));
    const twice = reducer(once, statsMeasured(coadd));
    expect(twice.stats.F158.counts).toEqual([1, 2, 3]);
    expect(twice.pooled).toEqual([coadd.fileSetName]);
    expect(twice.sigmas.F158).toEqual([[0.5], []]);

    const other = { ...coadd, fileSetName: 'r01020_p_v04003001005001_142p27x60y40_f158' };
    expect(reducer(twice, statsMeasured(other)).stats.F158.counts).toEqual([2, 4, 6]);
});

test('a smaller selection keeps the stats', () => {
    let state = reducer(undefined, statsMeasured(coadd));
    state = reducer(state, gpuStatusChanged('ready'));
    state = reducer(state, offsetsMeasured({ [coadd.fileSetName]: 0.5 }));
    const { stats, pooled, sigmas, gpu } = state;

    const cleared = reducer(state, mosaicCleared());
    const capped = reducer(cleared, mosaicCapped());
    for (const next of [cleared, capped]) {
        expect(next).toMatchObject({ stats, pooled, sigmas, gpu, offsets: {} });
    }
    expect(capped.status).toBe('capped');
});

// An edge-of-footprint coadd can have no finite pixel at level 2; a percentile of its histogram throws.
test('an all-zero histogram never enters stats', () => {
    const empty = { ...coadd, histogram: { min: 0, max: 1, counts: [0, 0, 0] } };
    const state = reducer(undefined, statsMeasured(empty));
    expect(state.stats.F158).toBeUndefined();
    expect(state.pooled).toEqual([coadd.fileSetName]);

    const other = { ...coadd, fileSetName: 'r01020_p_v04003001005001_142p27x60y40_f158' };
    expect(reducer(state, statsMeasured(other)).stats.F158.counts).toEqual([1, 2, 3]);
});
