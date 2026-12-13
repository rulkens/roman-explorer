import { describe, expect, it } from 'vitest';
import { sameValue } from '../../src/utils/processingRecipe/sameValue';

describe('sameValue', () => {
    it('a key holding undefined counts as absent', () => {
        expect(sameValue({ filter: 'F158', color: undefined }, { filter: 'F158' })).toBe(true);
        expect(sameValue({ filter: 'F158' }, { filter: 'F158', color: undefined })).toBe(true);
        expect(sameValue({ filter: 'F158', color: [1, 0, 0] }, { filter: 'F158' })).toBe(false);
    });
});
