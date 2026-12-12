import { describe, expect, it } from 'vitest';
import { defaultMix } from '../../src/utils/color/defaultMix';
import { coverageOf } from '../selection/areaPanel.helpers';

const filtersOf = (...filters: string[]) => defaultMix(coverageOf(...filters)).map((l) => l.filter);

describe('defaultMix', () => {
    it('the preferred three when the area has all of them', () => {
        expect(defaultMix(coverageOf('F062', 'F106', 'F129', 'F158', 'F213'))).toEqual([
            { filter: 'F106' },
            { filter: 'F129' },
            { filter: 'F158' },
        ]);
    });
    it('otherwise the shortest, middle and longest present', () => {
        // floor(4 / 2) = 2 picks F158.
        expect(filtersOf('F062', 'F106', 'F158', 'F213')).toEqual(['F062', 'F158', 'F213']);
    });
    it('two give both, one gives one, none gives none', () => {
        expect(filtersOf('F106', 'F158')).toEqual(['F106', 'F158']);
        expect(filtersOf('F106')).toEqual(['F106']);
        expect(defaultMix([])).toEqual([]);
    });
});
