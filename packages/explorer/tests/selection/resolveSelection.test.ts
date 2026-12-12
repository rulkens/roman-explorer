import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import { describe, expect, it } from 'vitest';
import type { SkycellCache } from '../../src/@types/skycells/SkycellCache';
import { resolveSelection } from '../../src/utils/selection/resolveSelection';

const a: Skycell = {
    name: 'a',
    corners: [
        [10, 0],
        [10.1, 0],
        [10.1, 0.1],
        [10, 0.1],
    ],
    programs: [],
    filters: [],
};
const cache: SkycellCache = { byName: new Map([['a', a]]), fetchedRanges: [] };

describe('resolveSelection', () => {
    it('resolves a name, and gives [] for an unknown name', () => {
        expect(resolveSelection({ kind: 'skycell', name: 'a' }, cache)).toEqual([a]);
        expect(resolveSelection({ kind: 'skycell', name: 'nope' }, cache)).toEqual([]);
        expect(resolveSelection({ kind: 'none' }, cache)).toEqual([]);
    });

    it('resolves an area to the skycells it overlaps', () => {
        const polygon: [number, number][] = [
            [9.9, -0.1],
            [10.2, -0.1],
            [10.2, 0.2],
            [9.9, 0.2],
        ];
        expect(resolveSelection({ kind: 'area', polygon }, cache)).toEqual([a]);
    });
});
