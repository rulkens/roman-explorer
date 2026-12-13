import { describe, expect, it } from 'vitest';
import { presetNameProblem } from '../../src/utils/processingRecipe/presetNameProblem';

describe('presetNameProblem', () => {
    it('a name of only spaces is empty', () => {
        expect(presetNameProblem('   ', [])).toBe('empty');
    });

    it('a name already in the picker is taken, whatever its case or edge spaces', () => {
        expect(presetNameProblem('  natural colour ', ['Natural colour'])).toBe('taken');
    });

    it('a fresh name passes', () => {
        expect(presetNameProblem('Natural colour 2', ['Natural colour'])).toBeNull();
    });
});
