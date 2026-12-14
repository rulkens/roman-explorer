import { expect, test } from 'vitest';
import { enclosedIslands } from '../../src/utils/source/enclosedIslands';

const N = NaN;
const I = Infinity;
const S = 0.4;

test('enclosedIslands returns enclosed NaN islands with their finite rim and skips edge-joined NaN', () => {
    // A NaN run from the left edge at row 1 reaching (1, 2); an L of three NaN at (2, 4), (3, 4), (3, 3) with a
    // +Infinity neighbour at (2, 5); a single NaN at (4, 1).
    // prettier-ignore
    const data = new Float32Array([
        S, S, S, S, S, S,
        N, N, N, S, S, S,
        S, S, S, S, N, I,
        S, S, S, N, N, S,
        S, N, S, S, S, S,
        S, S, S, S, S, S,
    ]);
    const islands = enclosedIslands({ width: 6, height: 6, data });

    const sorted = (indices: number[]) => [...indices].sort((a, b) => a - b);
    expect(islands.map((island) => sorted(island.pixels))).toEqual([[16, 21, 22], [25]]);
    // The L's rim: above (1, 4), left (2, 3), right (3, 5), below (4, 3) and (4, 4), and left of (3, 3) at
    // (3, 2); (2, 3) borders two of its pixels but counts once, and the +Infinity at (2, 5) is not finite.
    expect(sorted(islands[0].rim)).toEqual([10, 15, 20, 23, 27, 28]);
    expect(sorted(islands[1].rim)).toEqual([19, 24, 26, 31]);
});

test('enclosedIslands joins runs that meet only in a later row, and drops a set that reaches an edge there', () => {
    // A U at (1, 1)–(3, 3): its arms are separate runs until row 3 joins them. An L at (1, 5)–(2, 7)
    // reaches the right edge only through row 2, after its first run is labelled.
    // prettier-ignore
    const data = new Float32Array([
        S, S, S, S, S, S, S, S,
        S, N, S, N, S, N, S, S,
        S, N, S, N, S, N, N, N,
        S, N, N, N, S, S, S, S,
        S, S, S, S, S, S, S, S,
    ]);
    const islands = enclosedIslands({ width: 8, height: 5, data });

    expect(islands.map((island) => [...island.pixels].sort((a, b) => a - b))).toEqual([
        [9, 11, 17, 19, 25, 26, 27],
    ]);
});
