import { expect, test } from 'vitest';
import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import { groupByColor } from '../../src/services/skyAdapter/utils/groupByColor';

const cell = (name: string): Skycell => ({ name, corners: [], programs: [], filters: [] });

test('groupByColor keeps cell order within each colour', () => {
    const [a, b, c] = [cell('a'), cell('b'), cell('c')];
    const groups = groupByColor([a, b, c], (s) => (s.name === 'b' ? 'red' : 'blue'));
    expect([...groups.entries()]).toEqual([
        ['blue', [a, c]],
        ['red', [b]],
    ]);
});
