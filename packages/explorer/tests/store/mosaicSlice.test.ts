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

test('a cleared or capped plan resets offsets, not the GPU status or the pools', () => {
    let state = reducer(
        undefined,
        statsMeasured({ stats: { F158: histogram }, sigmas: { F158: [[0.5]] } }),
    );
    state = reducer(state, gpuStatusChanged('ready'));
    state = reducer(state, offsetsMeasured({ r01020_p_v04003001005001_142p27x59y40_f158: 0.5 }));
    const { stats, sigmas, gpu } = state;

    const cleared = reducer(state, mosaicCleared());
    const capped = reducer(cleared, mosaicCapped());
    for (const next of [cleared, capped]) {
        expect(next).toMatchObject({ stats, sigmas, gpu, offsets: {} });
    }
    expect(capped.status).toBe('capped');
});
