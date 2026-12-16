import { expect, test } from 'vitest';
import { groupFields } from '../../../src/utils/skycells/programs/groupFields';
import { squareSkycell } from './helpers/squareSkycell';

const LINK = 0.115;
const sizes = (groups: unknown[][]) => groups.map((g) => g.length);

test('groupFields joins a row of touching skycells into one field', () => {
    const row = [0, 1, 2, 3, 4].map((i) => squareSkycell(`c${i}`, 10 + i * 0.0767, 0));
    expect(sizes(groupFields(row, LINK))).toEqual([5]);
});

test('groupFields joins diagonal neighbours', () => {
    const cells = [squareSkycell('a', 10, 0), squareSkycell('b', 10.0767, 0.0767)];
    expect(sizes(groupFields(cells, LINK))).toEqual([2]);
});

test('groupFields splits far-apart groups, largest first', () => {
    const lone = squareSkycell('lone', 200, 40);
    const group = [0, 1, 2].map((i) => squareSkycell(`g${i}`, 10, i * 0.0767));
    const fields = groupFields([lone, ...group], LINK);
    expect(sizes(fields)).toEqual([3, 1]);
    expect(fields[1][0].name).toBe('lone');
});

test('groupFields keeps a one-skycell gap apart', () => {
    const cells = [squareSkycell('a', 10, 0), squareSkycell('b', 10 + 2 * 0.0767, 0)];
    expect(sizes(groupFields(cells, LINK))).toEqual([1, 1]);
});

test('groupFields joins across RA 0', () => {
    const cells = [squareSkycell('a', 359.97, 0), squareSkycell('b', 0.03, 0)];
    expect(sizes(groupFields(cells, LINK))).toEqual([2]);
});
