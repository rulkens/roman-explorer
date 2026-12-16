import { expect, test } from 'vitest';
import { pickThumb } from '../../../src/utils/skycells/programs/pickThumb';
import { toUnitVector } from '../../../src/utils/geometry/toUnitVector';
import { squareSkycell } from './helpers/squareSkycell';

const centre = toUnitVector(10, 0);

test('pickThumb prefers F158 nearest the centre', () => {
    const cells = [
        squareSkycell('far', 10.3, 0, ['F158']),
        squareSkycell('near', 10.01, 0, ['F158', 'F062']),
        squareSkycell('centre', 10, 0, ['F062']),
    ];
    expect(pickThumb(cells, centre)).toBe('near_f158');
});

test('pickThumb falls back down the filter order', () => {
    const cells = [squareSkycell('a', 10, 0, ['F213']), squareSkycell('b', 10.1, 0, ['F062'])];
    expect(pickThumb(cells, centre)).toBe('a_f213');
});

test('pickThumb returns null with no filters', () => {
    expect(pickThumb([squareSkycell('a', 10, 0, [])], centre)).toBeNull();
});
