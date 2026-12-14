import { expect, test } from 'vitest';
import { fillHoles } from '../../src/utils/source/fillHoles';
import { MASK_FILLED } from '../../src/utils/source/source.constants';

const N = NaN;
const I = Infinity;
const S = 0.4;

const maskOf = (size: number, holes: number[]) => {
    const mask = new Uint8Array(size);
    for (const p of holes) mask[p] = MASK_FILLED;
    return mask;
};

// Pull-push does not give a 1-px hole its rim mean: its 4×4 window's sky weighs in too.
test('fillHoles fills a 1-pixel hole from its window: 9/16 its own block, 3/16 each side block, 1/16 the diagonal', () => {
    // The window is rows and columns 1–4; the hole sits at its (1, 1).
    // prettier-ignore
    const data = new Float32Array([
        S, S, S, S, S,
        S, S, 1, S, S,
        S, 2, N, 3, S,
        S, S, 4, S, S,
        S, S, S, S, S,
    ]);
    const before = Array.from(data);

    fillHoles({ width: 5, height: 5, data }, maskOf(25, [12]));

    // Blocks: own (S + 1 + 2) / 3, right (3 + 3S) / 4, below (4 + 3S) / 4, diagonal S.
    const expected = (9 * 3.4) / 3 / 16 + (3 * 4.2) / 4 / 16 + (3 * 5.2) / 4 / 16 + 0.4 / 16;
    expect(data[12]).toBeCloseTo(expected, 6);
    expect(Array.from(data).filter((_, p) => p !== 12)).toEqual(before.filter((_, p) => p !== 12));
});

test("fillHoles fills a linear ramp's hole close to the ramp", () => {
    // value = column; a 2×2 hole at rows and columns 2–3, so its window is rows and columns 1–4.
    const data = new Float32Array(36).map((_, p) => p % 6);
    const hole = [14, 15, 20, 21];
    for (const p of hole) data[p] = NaN;

    fillHoles({ width: 6, height: 6, data }, maskOf(36, hole));

    // Each block of the window holds one hole pixel, so its mean is of three: left blocks 1 + 1/3, right
    // 1 + 8/3. Column 2 takes 3/4 of the left blocks and 1/4 of the right; column 3 the reverse. The ramp
    // reads 2 and 3; the fill gives 1.917 and 3.083, as a partial block's mean sits off its centre.
    const left = (3 * (1 + 1 / 3) + (1 + 8 / 3)) / 4;
    const right = (1 + 1 / 3 + 3 * (1 + 8 / 3)) / 4;
    for (const p of [14, 20]) expect(data[p]).toBeCloseTo(left, 5);
    for (const p of [15, 21]) expect(data[p]).toBeCloseTo(right, 5);
});

test('fillHoles never reads +Infinity or an unfilled NaN as input', () => {
    // A hole at (2, 2) beside a saturated pixel at (2, 3) and a no-data pixel at (3, 2), in a flat 2.
    // prettier-ignore
    const data = new Float32Array([
        2, 2, 2, 2, 2,
        2, 2, 2, 2, 2,
        2, 2, N, I, 2,
        2, 2, N, 2, 2,
        2, 2, 2, 2, 2,
    ]);

    fillHoles({ width: 5, height: 5, data }, maskOf(25, [12]));

    expect(data[12]).toBe(2);
    expect(data[13]).toBe(Infinity);
    expect(data[17]).toBeNaN();
});
