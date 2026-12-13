import type { Step } from '@roman-explorer/shared/@types/processingRecipe/Step';
import { describe, expect, it } from 'vitest';
import { STEP_REGISTRY } from '../../../src/processingRecipes/processingRecipes.constants';
import { choiceConflicts } from '../../../src/utils/processingRecipe/editor/choiceConflicts';
import { blockedNotes } from '../../../src/utils/processingRecipe/editor/blockedNotes';
import { enableConflict } from '../../../src/utils/processingRecipe/editor/enableConflict';
import { defaultStep } from '../../../src/utils/processingRecipe/steps/defaultStep';
import { processingRecipeConflicts } from '../../../src/utils/processingRecipe/processingRecipeConflicts';

const colormap = { ...defaultStep('colour'), mode: 'colormap' } as Step;
const combineSpec = STEP_REGISTRY.combine.fields[0];
const combineAdd = { kind: 'combine', mode: 'add', enabled: true } as Step;
const luminance = (enabled: boolean): Step => ({ ...defaultStep('luminance'), enabled });

describe('choiceConflicts', () => {
    it('blocks only the values that add an issue', () => {
        const blocked = choiceConflicts([colormap, combineAdd], 'combine', combineSpec);
        expect(Object.keys(blocked).sort()).toEqual(['lupton', 'screen']);
        expect(blocked.screen).toBe('Colour map needs Combine set to Add');
    });

    it('does not blame an option for an issue the processing recipe already has', () => {
        const screen = { ...combineAdd, mode: 'screen' } as Step;
        expect(choiceConflicts([colormap, screen], 'combine', combineSpec)).toEqual({});
    });
});

describe('enableConflict', () => {
    it('blocks luminance under a colour map', () => {
        expect(enableConflict([colormap, combineAdd, luminance(false)], 'luminance')).toBe(
            'Luminance needs Colour set to Filter hues',
        );
        expect(enableConflict([defaultStep('colour'), luminance(false)], 'luminance')).toBeNull();
    });

    it('never blocks a step that is already on', () => {
        expect(enableConflict([colormap, combineAdd, luminance(true)], 'luminance')).toBeNull();
    });
});

describe('PROCESSING_RECIPE_RULES', () => {
    it('a step that is off breaks no rule', () => {
        expect(processingRecipeConflicts([colormap, combineAdd, luminance(false)])).toEqual([]);
        expect(processingRecipeConflicts([colormap, combineAdd, luminance(true)])).toHaveLength(1);
    });
});

describe('blockedNotes', () => {
    it('names the options of one issue together', () => {
        const blocked = choiceConflicts([colormap, combineAdd], 'combine', combineSpec);
        expect(blockedNotes(combineSpec, blocked)).toEqual([
            'Lupton, Screen: Colour map needs Combine set to Add',
        ]);
    });
});
