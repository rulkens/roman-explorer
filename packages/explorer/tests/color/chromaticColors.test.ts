import { describe, expect, it } from 'vitest';
import { chromaticColors } from '../../src/utils/color/chromaticColors';

const colorsOf = (filters: string[]) => chromaticColors(filters).map((f) => [...f.color]);

describe('chromaticColors', () => {
    it('two filters are blue then red', () => {
        expect(chromaticColors(['F106', 'F158'])).toEqual([
            { filter: 'F106', color: [0, 0, 1] },
            { filter: 'F158', color: [1, 0, 0] },
        ]);
    });
    it('three filters are blue, green, red', () => {
        expect(colorsOf(['F106', 'F129', 'F158'])).toEqual([
            [0, 0, 1],
            [0, 1, 0],
            [1, 0, 0],
        ]);
    });
    it('five filters step through cyan and yellow', () => {
        expect(colorsOf(['a', 'b', 'c', 'd', 'e'])).toEqual([
            [0, 0, 1],
            [0, 1, 1],
            [0, 1, 0],
            [1, 1, 0],
            [1, 0, 0],
        ]);
    });
    it('one filter is white; none is empty', () => {
        expect(colorsOf(['F158'])).toEqual([[1, 1, 1]]);
        expect(chromaticColors([])).toEqual([]);
    });
});
