import { expect, test } from 'vitest';
import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import { selectSkycellsInPolygon } from '../../src/utils/selection/selectSkycellsInPolygon';
import { pointProbe } from '../../src/services/skyAdapter/utils/pointProbe';

const cell: Skycell = {
    name: 'c',
    corners: [
        [10, 20],
        [10.1, 20],
        [10.1, 20.1],
        [10, 20.1],
    ],
    programs: [],
    filters: [],
};

test('pointProbe overlaps a skycell only when the point is inside it', () => {
    expect(selectSkycellsInPolygon([cell], pointProbe(10.05, 20.05))).toEqual([cell]);
    expect(selectSkycellsInPolygon([cell], pointProbe(10.5, 20.05))).toEqual([]);
});
