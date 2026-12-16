import { expect, test } from 'vitest';
import type { OutputHistogram } from '../../src/@types/overlay/histogram/OutputHistogram';
import type { RootState } from '../../src/@types/store/RootState';
import {
    clipInspectSet,
    clipPreviewSet,
    gpuStatusChanged,
    histogramMeasured,
    mosaicCapped,
    mosaicCleared,
    offsetsMeasured,
} from '../../src/store/mosaic/actions';
import { mosaicSlice } from '../../src/store/mosaic/mosaicSlice';
import { selectOutputHistogram } from '../../src/store/mosaic/selectors/selectOutputHistogram';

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

test('mosaicCleared keeps the clip pins and the histogram and drops the hovered side', () => {
    const histogram: OutputHistogram = {
        bins: { red: [3], green: [3], blue: [3] },
        total: 3,
        clip: { shadows: 0, highlights: 1 / 3 },
    };
    let state = reducer(undefined, histogramMeasured(histogram));
    state = reducer(state, clipInspectSet({ shadows: true, highlights: false }));
    state = reducer(state, clipPreviewSet('highlights'));
    const pins = state.clipInspect;

    const cleared = reducer(state, mosaicCleared());

    expect(cleared.clipInspect).toBe(pins);
    expect(cleared.histogram).toBe(histogram);
    expect(cleared.clipPreview).toBeNull();
});

test('selectOutputHistogram is null once the GPU is lost', () => {
    const histogram: OutputHistogram = {
        bins: { red: [1], green: [1], blue: [1] },
        total: 1,
        clip: { shadows: 0, highlights: 0 },
    };
    const ready = reducer(
        reducer(undefined, gpuStatusChanged('ready')),
        histogramMeasured(histogram),
    );
    const lost = reducer(ready, gpuStatusChanged('lost'));

    expect(selectOutputHistogram({ mosaic: ready } as RootState)).toBe(histogram);
    expect(selectOutputHistogram({ mosaic: lost } as RootState)).toBeNull();
});
