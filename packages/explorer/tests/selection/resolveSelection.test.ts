import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import { describe, expect, it } from 'vitest';
import type { SkycellCache } from '../../src/@types/skycells/SkycellCache';
import { resolveSelection } from '../../src/utils/selection/resolveSelection';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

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

const b: Skycell = { ...a, name: 'b' };
const cache2: SkycellCache = {
    byName: new Map([
        ['a', a],
        ['b', b],
    ]),
    fetchedRanges: [],
};

describe('resolveSelection', () => {
    it('resolves a name, and gives [] for an unknown name', () => {
        expect(resolveSelection({ kind: 'skycells', names: ['a'] }, cache, false)).toEqual([a]);
        expect(resolveSelection({ kind: 'skycells', names: ['nope'] }, cache, false)).toEqual([]);
        expect(resolveSelection({ kind: 'none' }, cache, false)).toEqual([]);
    });

    it('resolves several names and skips unknown ones', () => {
        const names = ['nope', 'b', 'a'];
        expect(resolveSelection({ kind: 'skycells', names }, cache2, false)).toEqual([b, a]);
    });

    it('resolves an area to the skycells it overlaps', () => {
        const polygon: Vec2[] = [
            [9.9, -0.1],
            [10.2, -0.1],
            [10.2, 0.2],
            [9.9, 0.2],
        ];
        expect(resolveSelection({ kind: 'area', polygon }, cache, false)).toEqual([a]);
    });

    it('resolves an area the API called too wide to nothing, not to the cached part', () => {
        const polygon: Vec2[] = [
            [9.9, -0.1],
            [10.2, -0.1],
            [10.2, 0.2],
            [9.9, 0.2],
        ];
        expect(resolveSelection({ kind: 'area', polygon }, cache, true)).toEqual([]);
    });
});
