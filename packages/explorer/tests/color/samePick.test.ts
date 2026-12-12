import { describe, expect, it } from 'vitest';
import { samePick } from '../../src/utils/color/samePick';

describe('samePick', () => {
    it('matches a colour by value, not by array identity', () => {
        expect(samePick([1, 0, 1], [1, 0, 1])).toBe(true);
        expect(samePick([1, 0, 1], [1, 0, 0])).toBe(false);
    });

    it('never matches a word to a colour', () => {
        expect(samePick('auto', 'auto')).toBe(true);
        expect(samePick('off', [0, 0, 0])).toBe(false);
    });
});
