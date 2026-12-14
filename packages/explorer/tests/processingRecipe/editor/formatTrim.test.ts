import { describe, expect, it } from 'vitest';
import { formatTrim } from '../../../src/utils/processingRecipe/editor/formatTrim';

describe('formatTrim', () => {
    it('signs an offset with a plus or a true minus, in the step’s decimals', () => {
        expect(formatTrim(0.4, 0, 0.05)).toBe('+0.40');
        expect(formatTrim(-0.25, 0, 0.05)).toBe('−0.25');
    });

    it('shows an offset that rounds to zero unsigned', () => {
        expect(formatTrim(0, 0, 0.05)).toBe('0.00');
        expect(formatTrim(-0.001, 0, 0.05)).toBe('0.00');
    });
});
