import { expect, test } from 'vitest';
import { skyGrid } from '../../src/utils/noise/skyGrid';
import { seededGaussian } from './seededGaussian';

const SIDE = 1200;
const BASE = 0.3;

/** A level-2-sized image: σ 0.005 noise on `value(x, y)`, so a window straddling a 0.01 step is one smooth mixture. */
function level(value: (x: number, y: number) => number) {
    const noise = seededGaussian(SIDE * SIDE, 0.005);
    const data = noise.map((v, i) => v + value(i % SIDE, Math.floor(i / SIDE)));
    return { width: SIDE, height: SIDE, data };
}

test('a node is the clipped median of its window', () => {
    // Nodes sit at x = 0, 200, …, 1200; column 3 (x = 600) straddles the step, half its window on each side.
    const grid = skyGrid(level((x) => (x < 600 ? BASE : BASE + 0.01)));
    expect([grid.nodes, grid.level, grid.values.length]).toEqual([7, 2, 49]);
    grid.values.forEach((sky, n) => {
        const column = n % 7;
        const expected = column < 3 ? BASE : column > 3 ? BASE + 0.01 : BASE + 0.005;
        expect(Math.abs(sky! - expected)).toBeLessThan(0.0005);
    });
});

test('corner and edge windows are clipped to the core', () => {
    // Only the outer 100 px are BASE: a window shifted inward instead of clipped would read BASE + 0.01.
    const outer = (x: number, y: number) => Math.min(x, y, SIDE - 1 - x, SIDE - 1 - y) < 100;
    const grid = skyGrid(level((x, y) => (outer(x, y) ? BASE : BASE + 0.01)));
    grid.values.forEach((sky, n) => {
        const [row, column] = [Math.floor(n / 7), n % 7];
        const boundary = row === 0 || row === 6 || column === 0 || column === 6;
        expect(Math.abs(sky! - (boundary ? BASE : BASE + 0.01))).toBeLessThan(0.0005);
    });
});
