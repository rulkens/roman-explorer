import { expect, test } from 'vitest';
import { footprintPath } from '../../../src/utils/skycells/programs/footprintPath';
import { toUnitVector } from '../../../src/utils/geometry/toUnitVector';
import { squareSkycell } from './helpers/squareSkycell';

const runs = (path: string) => path.match(/M[^z]*z/g) ?? [];

test('footprintPath fills one run per row for a single skycell', () => {
    const { size, path } = footprintPath([squareSkycell('a', 0, 0)], toUnitVector(0, 0));
    expect(size).toEqual([2, 2]);
    expect(runs(path)).toEqual(['M0 0h2v1h-2z', 'M0 1h2v1h-2z']);
});

test('footprintPath puts north up and east on the left', () => {
    // An L of three cells, no symmetry: north-east, south-east and south-west.
    const cells = [
        squareSkycell('ne', 0.2, 0.2),
        squareSkycell('se', 0.2, 0),
        squareSkycell('sw', 0, 0),
    ];
    const { path } = footprintPath(cells, toUnitVector(0.1, 0.1));
    const starts = runs(path).map((run) => run.slice(1).split(/[ h]/).map(Number));
    const lastRow = Math.max(...starts.map(([, y]) => y));
    const top = starts.filter(([, y]) => y === 0);
    const bottom = starts.filter(([, y]) => y === lastRow);
    // Top row: only the north-east cell, at the left edge. Bottom row: south-east left, south-west right.
    expect(top.map(([x]) => x)).toEqual([0]);
    expect(bottom.map(([x]) => x)[0]).toBe(0);
    expect(bottom).toHaveLength(2);
});

test('footprintPath caps the grid at 64 cells across a wide field', () => {
    const cells = Array.from({ length: 40 }, (_, i) => squareSkycell(`c${i}`, i * 0.25, i * 0.1));
    const { size } = footprintPath(cells, toUnitVector(5, 2));
    expect(Math.max(...size)).toBeLessThanOrEqual(64);
    expect(Math.max(...size)).toBeGreaterThan(32);
});

test('footprintPath leaves no hole inside a solid block of skycells', () => {
    const cells = [];
    for (let i = 0; i < 6; i++)
        for (let j = 0; j < 6; j++) cells.push(squareSkycell(`c${i}${j}`, i * 0.0767, j * 0.0767));
    const { size, path } = footprintPath(cells, toUnitVector(0.19, 0.19));
    // Every row is one run spanning the whole grid.
    expect(runs(path)).toHaveLength(size[1]);
    for (const run of runs(path)) expect(run).toMatch(new RegExp(`^M0 \\d+h${size[0]}v1`));
});
