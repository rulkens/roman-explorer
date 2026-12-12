import { describe, expect, it } from 'vitest';
import { coverageByFilter } from '../../src/utils/selection/coverageByFilter';
import { cell } from './areaPanel.helpers';

describe('coverageByFilter', () => {
    it('counts how many skycells carry each filter', () => {
        const cells = [
            cell('A', { F106: 1, F158: 1 }),
            cell('B', { F158: 1 }),
            cell('C', { F158: 1, F213: 1 }),
        ];
        expect(coverageByFilter(cells)).toEqual([
            { filter: 'F106', count: 1 },
            { filter: 'F158', count: 3 },
            { filter: 'F213', count: 1 },
        ]);
    });
});
