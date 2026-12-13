import { expect, test } from 'vitest';
import {
    gpuStatusChanged,
    mosaicCapped,
    mosaicCleared,
    offsetsMeasured,
} from '../../src/store/mosaic/actions';
import { mosaicSlice } from '../../src/store/mosaic/mosaicSlice';

const { reducer } = mosaicSlice;

test('a cleared or capped plan resets offsets, not the GPU status', () => {
    let state = reducer(undefined, gpuStatusChanged('ready'));
    state = reducer(state, offsetsMeasured({ r01020_p_v04003001005001_142p27x59y40_f158: 0.5 }));

    const cleared = reducer(state, mosaicCleared());
    const capped = reducer(cleared, mosaicCapped());
    for (const next of [cleared, capped]) {
        expect(next).toMatchObject({ gpu: 'ready', offsets: {} });
    }
    expect(capped.status).toBe('capped');
});
