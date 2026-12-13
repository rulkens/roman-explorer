import type { Step } from '@roman-explorer/shared/@types/recipe/Step';
import { describe, expect, it } from 'vitest';
import { STEP_REGISTRY } from '../../src/recipes/recipes.constants';
import { choiceConflicts } from '../../src/utils/recipe/editor/choiceConflicts';
import { enableConflict } from '../../src/utils/recipe/editor/enableConflict';

const colormap = { ...STEP_REGISTRY.colour.defaults, mode: 'colormap' } as Step;
const combineSpec = STEP_REGISTRY.combine.fields[0];
const combineAdd = { kind: 'combine', mode: 'add' } as Step;

describe('choiceConflicts', () => {
    it('blocks only the values that add an issue', () => {
        const blocked = choiceConflicts([colormap, combineAdd], 'combine', combineSpec);
        expect(Object.keys(blocked).sort()).toEqual(['lupton', 'screen']);
        expect(blocked.screen).toBe('Screen: Colour map needs Combine set to Add');
    });

    it('does not blame an option for an issue the recipe already has', () => {
        const screen = { ...combineAdd, mode: 'screen' } as Step;
        expect(choiceConflicts([colormap, screen], 'combine', combineSpec)).toEqual({});
    });
});

describe('enableConflict', () => {
    it('blocks luminance under a colour map', () => {
        expect(enableConflict([colormap, combineAdd], 'luminance')).toBe(
            'Luminance needs Colour set to Filter hues',
        );
        expect(enableConflict([STEP_REGISTRY.colour.defaults], 'luminance')).toBeNull();
    });
});
