import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import { describe, expect, it } from 'vitest';
import { widestFilter } from '../../../src/utils/filters/widestFilter';

const mixOf = (...filters: FilterId[]) => filters.map((filter) => ({ filter }));

describe('widestFilter', () => {
    it('picks F146 when mixed, else the next widest', () => {
        expect(widestFilter(mixOf('F106', 'F146', 'F213'))).toBe('F146');
        expect(widestFilter(mixOf('F106', 'F158', 'F213'))).toBe('F158');
    });

    it('of an empty mix is null', () => {
        expect(widestFilter([])).toBeNull();
    });
});
