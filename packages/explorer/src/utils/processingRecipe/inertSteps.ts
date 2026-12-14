import type { ProcessingRecipe } from '@roman-explorer/shared/@types/processingRecipe/ProcessingRecipe';
import type { StepKind } from '@roman-explorer/shared/@types/processingRecipe/StepKind';
import { COLOUR_MAP_DRAWS } from '../../processingRecipes/steps/colour/colourStep.constants';
import { stepOf } from './steps/stepOf';

/** The steps the colour step makes inert, drawn as COLOUR_MAP_DRAWS says and hidden in the editor. */
export function inertSteps(processingRecipe: ProcessingRecipe): StepKind[] {
    if (stepOf(processingRecipe, 'colour').mode !== 'colormap') return [];
    return Object.keys(COLOUR_MAP_DRAWS) as StepKind[];
}
