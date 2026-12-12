import { describe, expect, it } from 'vitest';
import { mixFor } from '../../src/utils/color/mixFor';
import { coverageOf } from '../selection/areaPanel.helpers';

const area = coverageOf('F106', 'F129', 'F158');

describe('mixFor', () => {
    it("nothing picked shows the area's default", () => {
        expect(mixFor(area, null)).toEqual([
            { filter: 'F106' },
            { filter: 'F129' },
            { filter: 'F158' },
        ]);
    });
    it('a picked mix keeps only the filters the area has, colours included', () => {
        expect(mixFor(area, [{ filter: 'F106', color: [1, 0, 1] }, { filter: 'F213' }])).toEqual([
            { filter: 'F106', color: [1, 0, 1] },
        ]);
    });
    it('a picked mix the area has none of is empty, never the default', () => {
        expect(mixFor(area, [{ filter: 'F213' }])).toEqual([]);
        expect(mixFor(area, [])).toEqual([]);
    });
});
