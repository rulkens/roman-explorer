import { expect, test } from 'vitest';
import { saturatedPixels } from '../../src/utils/source/saturatedPixels';

const N = NaN;
/** A saturated star's wings and the sky, MJy/sr: far either side of any sensible threshold. */
const B = 2000;
const S = 0.4;

test('an enclosed NaN pair in bright wings is saturated; NaN joined to the edge stays no data', () => {
    // 6x6, (row, col): a NaN border on the top and left, reaching in at (1, 2); a NaN pair at (3, 3) and
    // (3, 4) inside a bright star.
    // prettier-ignore
    const data = new Float32Array([
        N, N, N, N, N, N,
        N, S, N, S, S, S,
        N, S, S, B, B, S,
        N, S, B, N, N, B,
        N, S, S, B, B, S,
        N, S, S, S, S, S,
    ]);
    expect(saturatedPixels({ width: 6, height: 6, data })).toEqual([3 * 6 + 3, 3 * 6 + 4]);
});

test('an enclosed NaN island in the sky is a masked pixel, not saturation', () => {
    // prettier-ignore
    const data = new Float32Array([
        S, S, S, S,
        S, N, N, S,
        S, S, S, S,
    ]);
    expect(saturatedPixels({ width: 4, height: 3, data })).toEqual([]);
});
