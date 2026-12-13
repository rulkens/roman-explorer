import type { Step } from '@roman-explorer/shared/@types/recipe/Step';
import { describe, expect, it } from 'vitest';
import { STEP_REGISTRY } from '../../src/recipes/recipes.constants';
import { recipeConflicts } from '../../src/utils/recipe/recipeConflicts';

const colormap = { ...STEP_REGISTRY.colour.defaults, mode: 'colormap' } as Step;
const combine = (mode: string) => ({ kind: 'combine', mode }) as Step;
const luminance = STEP_REGISTRY.luminance.defaults;

describe('recipeConflicts', () => {
    it('finds each rule, indexed in the given list', () => {
        expect(recipeConflicts([colormap, combine('screen')])).toEqual([
            { step: 0, message: 'Colour map needs Combine set to Add' },
        ]);
        expect(recipeConflicts([colormap, combine('add'), luminance])).toEqual([
            { step: 2, message: 'Luminance needs Colour set to Filter hues' },
        ]);
    });

    it('a clean recipe has none', () => {
        expect(recipeConflicts([STEP_REGISTRY.colour.defaults, luminance])).toEqual([]);
    });
});
