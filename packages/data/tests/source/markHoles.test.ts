import { expect, test } from 'vitest';
import type { HoleRule } from '../../src/@types/source/HoleRule';
import { markHoles } from '../../src/utils/source/markHoles';
import { MASK_FILLED, MASK_SATURATED } from '../../src/utils/source/source.constants';

const N = NaN;
/** A saturated star's wings and the sky, MJy/sr: far either side of the rules' 100. */
const B = 2000;
const S = 0.4;
/** Small caps, so one 8×8 image holds an island on each side of both. */
const RULES: readonly HoleRule[] = [
    { rimMedianMin: 100, maxPx: 2, saturated: true },
    { rimMedianMin: -Infinity, maxPx: 1, saturated: false },
];

test('markHoles flags a bright-rimmed island SAT+FILLED, a dark one FILLED, an over-cap core SAT with +Infinity, and leaves edge-joined NaN at 0', () => {
    // (row, col): edge-joined NaN at the top left; a 2-px dropout at (1, 5)-(1, 6); a 1-px core at (3, 2);
    // a 1-px dropout at (3, 6); a 3-px core at (5, 2)-(5, 4).
    // prettier-ignore
    const data = new Float32Array([
        N, N, S, S, S, S, S, S,
        N, S, S, S, S, N, N, S,
        S, S, B, B, B, S, S, S,
        S, B, N, B, S, S, N, S,
        S, S, B, B, B, B, S, S,
        S, B, N, N, N, B, S, S,
        S, S, B, B, B, S, S, S,
        S, S, S, S, S, S, S, S,
    ]);
    const before = Array.from(data);
    const at = (row: number, col: number) => row * 8 + col;
    const core = [at(5, 2), at(5, 3), at(5, 4)];

    const mask = markHoles({ width: 8, height: 8, data }, RULES, -Infinity);

    const flagged = [...mask.keys()].filter((p) => mask[p]).map((p) => [p, mask[p]]);
    expect(flagged).toEqual([
        [at(3, 2), MASK_SATURATED | MASK_FILLED],
        [at(3, 6), MASK_FILLED],
        ...core.map((p) => [p, MASK_SATURATED]),
    ]);
    for (const p of core) expect(data[p]).toBe(Infinity);
    // Everything else is as it was: the holes to fill stay NaN for fillHoles, the 2-px dropout stays no data.
    expect(Array.from(data).filter((_, p) => !core.includes(p))).toEqual(
        before.filter((_, p) => !core.includes(p)),
    );
});

test('markHoles marks an island ringed only by +Infinity as saturated (+Infinity, SAT, not FILLED)', () => {
    const I = Infinity;
    // prettier-ignore
    const data = new Float32Array([
        S, I, S,
        I, N, I,
        S, I, S,
    ]);

    const mask = markHoles({ width: 3, height: 3, data }, RULES, -Infinity);

    expect(Array.from(mask)).toEqual([0, 0, 0, 0, MASK_SATURATED, 0, 0, 0, 0]);
    expect(data[4]).toBe(Infinity);
});

test('markHoles takes a pixel under the sky floor for a hole: a cold pixel in a core fills as SAT, sky noise stays', () => {
    // Fornax A's F158 coadd holds isolated values down to -3270 MJy/sr inside its bright core. A sky-subtracted
    // coadd's noise dips below 0 too, but stays above its floor.
    // prettier-ignore
    const data = new Float32Array([
        B, B, B, S, S, S,
        B, -3270, B, S, -0.5, S,
        B, B, B, S, S, S,
    ]);

    const mask = markHoles({ width: 6, height: 3, data }, RULES, -1);

    expect(mask[7]).toBe(MASK_SATURATED | MASK_FILLED);
    expect(data[7]).toBeNaN();
    expect(mask[10]).toBe(0);
    expect(data[10]).toBe(-0.5);
});
