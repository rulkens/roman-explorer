import { expect, test } from 'vitest';
import type { MosaicState } from '../../src/@types/store/slices/MosaicState';
import type { RootState } from '../../src/@types/store/RootState';
import { histogramMeasured, mosaicProgress } from '../../src/store/mosaic/actions';
import { mosaicSlice } from '../../src/store/mosaic/mosaicSlice';
import { selectMeasuredPools } from '../../src/store/mosaic/selectors/selectMeasuredPools';
import { selectMosaicStatusLine } from '../../src/store/mosaic/selectors/selectMosaicStatusLine';

const { reducer } = mosaicSlice;
const root = (mosaic: MosaicState) => ({ mosaic }) as RootState;

// The histogram reads back up to 4 times a second; a new reference here re-renders the step editor.
test('a histogram reading keeps the status line and the measured pools', () => {
    const before = reducer(undefined, mosaicProgress({ done: 1, total: 4, failed: 0 }));
    const after = reducer(
        before,
        histogramMeasured({
            bins: { red: [1], green: [1], blue: [1] },
            total: 1,
            clip: { shadows: 0, highlights: 0 },
        }),
    );
    expect(selectMosaicStatusLine(root(after))).toBe(selectMosaicStatusLine(root(before)));
    expect(selectMeasuredPools(root(after))).toBe(selectMeasuredPools(root(before)));
});

test('progress reaches the status line', () => {
    const before = reducer(undefined, mosaicProgress({ done: 1, total: 4, failed: 0 }));
    const line = selectMosaicStatusLine(root(before));
    const after = reducer(before, mosaicProgress({ done: 2, total: 4, failed: 0 }));
    expect(selectMosaicStatusLine(root(after))).toMatchObject({ done: 2, total: 4 });
    expect(selectMosaicStatusLine(root(after))).not.toBe(line);
});
