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

// Pull-push does not give a 1-px hole its rim mean (2.5 here): the sky in its window weighs in too.
test('fillHoles fills a 1-pixel hole from its windows: the hole at each corner of its 2×2 block in turn', () => {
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

    // Each 4×4 window gives 9/16 of the hole's own block, 3/16 of each side block and 1/16 of the diagonal one.
    // Over the four windows the own blocks hold every rim pixel twice and S four times, in 3-pixel means; the
    // side blocks hold every rim pixel twice, each beside 3 S, in 4-pixel means; the diagonal is S.
    const rim = 1 + 2 + 3 + 4;
    const own = (2 * rim + 4 * S) / 3 / 4;
    const side = (2 * rim + 8 * 3 * S) / 4 / 8;
    expect(data[12]).toBeCloseTo((9 / 16) * own + (6 / 16) * side + S / 16, 6);
    expect(Array.from(data).filter((_, p) => p !== 12)).toEqual(before.filter((_, p) => p !== 12));
});

test('fillHoles fills a 1-px hole in a linear ramp to the ramp value', () => {
    // value = 1 + column + 2 · row; the hole at (3, 4) reads 1 + 4 + 6 = 11.
    const data = new Float32Array(64).map((_, p) => 1 + (p % 8) + 2 * Math.floor(p / 8));
    data[28] = NaN;

    fillHoles({ width: 8, height: 8, data }, maskOf(64, [28]));

    expect(Math.abs(data[28] - 11) / 11).toBeLessThan(0.02);
});

test('fillHoles gives a 1-px hole with a mirror-symmetric rim the same value at every offset from the block grid', () => {
    // prettier-ignore
    const pattern = [
        2, 1, 2,
        3, N, 3,
        2, 1, 2,
    ];
    const fillAt = (row: number, col: number) => {
        const data = new Float32Array(81).fill(S);
        pattern.forEach((v, k) => (data[(row + Math.floor(k / 3)) * 9 + col + (k % 3)] = v));
        const hole = (row + 1) * 9 + col + 1;
        fillHoles({ width: 9, height: 9, data }, maskOf(81, [hole]));
        return data[hole];
    };

    const fills = [fillAt(2, 2), fillAt(3, 3), fillAt(2, 3)];
    expect(fills[1]).toBeCloseTo(fills[0], 6);
    expect(fills[2]).toBeCloseTo(fills[0], 6);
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

test('fillHoles fills two holes with overlapping windows the same as each alone', () => {
    // Uneven values, so a fill read back as input would move the other hole's fill.
    const source = () => {
        const data = new Float32Array(64).map((_, p) => ((p * 7) % 11) / 4);
        data[27] = NaN;
        data[29] = NaN;
        return data;
    };
    const alone = [27, 29].map((p) => {
        const data = source();
        fillHoles({ width: 8, height: 8, data }, maskOf(64, [p]));
        return data[p];
    });
    const both = source();

    fillHoles({ width: 8, height: 8, data: both }, maskOf(64, [27, 29]));

    expect(both[27]).toBeCloseTo(alone[0], 6);
    expect(both[29]).toBeCloseTo(alone[1], 6);
});
