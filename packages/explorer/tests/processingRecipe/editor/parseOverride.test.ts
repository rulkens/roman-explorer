import { describe, expect, it } from 'vitest';
import { parseOverride } from '../../../src/utils/processingRecipe/editor/parseOverride';

describe('parseOverride', () => {
    it('a blank box clears the override', () => {
        expect(parseOverride('', 0)).toBeUndefined();
        expect(parseOverride('  ', -Infinity)).toBeUndefined();
    });

    it('a value at or below the bound is not a value yet, so typing past it is kept', () => {
        expect(parseOverride('0', 0)).toBeNull();
        expect(parseOverride('0.5', 0)).toBe(0.5);
        expect(parseOverride('-1', 0)).toBeNull();
    });

    it('an unbounded field takes zero and negatives, but not text', () => {
        expect(parseOverride('0', -Infinity)).toBe(0);
        expect(parseOverride('-0.2', -Infinity)).toBe(-0.2);
        expect(parseOverride('e', -Infinity)).toBeNull();
    });
});
