import { expect, test } from 'vitest';
import { fillSmallHoles } from '../../src/utils/source/fillSmallHoles';

const N = NaN;
const I = Infinity;
/** Sky, MJy/sr: on the diagonals only, so a fill that read them would miss the hand-computed mean. */
const S = 0.4;

test('fillSmallHoles fills an enclosed single pixel with its rim mean', () => {
    // prettier-ignore
    const data = new Float32Array([
        S, S, S, S, S,
        S, S, 1, S, S,
        S, 2, N, 3, S,
        S, S, 4, S, S,
        S, S, S, S, S,
    ]);
    const before = Array.from(data);

    expect(fillSmallHoles({ width: 5, height: 5, data }, 1)).toBe(1);
    // (1 + 2 + 3 + 4) / 4
    expect(data[12]).toBe(2.5);
    expect(Array.from(data).filter((_, p) => p !== 12)).toEqual(before.filter((_, p) => p !== 12));
});

test('fillSmallHoles leaves an island over maxPx, an edge-connected run and an all-Infinity rim as NaN', () => {
    // A 2-px run joined to the left edge at row 1, a 1-px hole ringed by Infinity at (2, 5), a 3-px island at row 4.
    // prettier-ignore
    const data = new Float32Array([
        S, S, S, S, S, S, S,
        N, N, S, S, S, I, S,
        S, S, S, S, I, N, I,
        S, S, S, S, S, I, S,
        S, N, N, N, S, S, S,
        S, S, S, S, S, S, S,
        S, S, S, S, S, S, S,
    ]);
    const before = Array.from(data);

    expect(fillSmallHoles({ width: 7, height: 7, data }, 2)).toBe(0);
    expect(Array.from(data)).toEqual(before);
});

test('fillSmallHoles ignores +Infinity rim pixels in the mean', () => {
    // A hole beside a saturated core: two rim pixels are +Infinity.
    // prettier-ignore
    const data = new Float32Array([
        S, S, S, S, S,
        S, S, I, S, S,
        S, I, N, 2, S,
        S, S, 6, S, S,
        S, S, S, S, S,
    ]);

    expect(fillSmallHoles({ width: 5, height: 5, data }, 1)).toBe(1);
    // (2 + 6) / 2
    expect(data[12]).toBe(4);
});
