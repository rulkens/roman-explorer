import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import { expect, test } from 'vitest';
import { cellsInView } from '../../src/utils/sky/cellsInView';

const at = (name: string, ra: number, dec: number): Skycell => ({
    name,
    corners: [[ra, dec]],
    programs: [],
    filters: [],
});

test('cellsInView keeps cells inside the radius (and its margin) across RA 0', () => {
    const near = at('near', 359.5, 0);
    const edge = at('edge', 1.04, 0);
    const far = at('far', 5, 0);
    expect(cellsInView([near, edge, far], [0, 0], 1)).toEqual([near, edge]);
});
