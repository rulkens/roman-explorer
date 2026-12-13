import { expect, test } from 'vitest';
import { parseFileSetName } from '../../src/utils/skycells/parseFileSetName';

test('parseFileSetName splits skycell and filter', () => {
    expect(parseFileSetName('r01020_p_v04003001005001_142p27x59y40_f158')).toEqual({
        skycell: '142p27x59y40',
        filter: 'F158',
    });
});
