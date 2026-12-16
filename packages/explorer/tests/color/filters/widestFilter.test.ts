import { describe, expect, it } from 'vitest';
import { widestFilter } from '../../../src/utils/filters/widestFilter';

describe('widestFilter', () => {
    it('picks F146 when mixed, else the next widest', () => {
        expect(widestFilter(['F106', 'F146', 'F213'])).toBe('F146');
        expect(widestFilter(['F106', 'F158', 'F213'])).toBe('F158');
    });

    it('of an empty mix is null', () => {
        expect(widestFilter([])).toBeNull();
    });
});
