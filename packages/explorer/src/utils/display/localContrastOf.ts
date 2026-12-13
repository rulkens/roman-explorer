import type { Recipe } from '@roman-explorer/shared/@types/recipe/Recipe';
import type { LocalContrastStep } from '@roman-explorer/shared/@types/recipe/steps/LocalContrastStep';
import { LOCAL_CONTRAST_IDENTITY } from './display.constants';

/** The recipe's local contrast step, or the identity when it has none (not the registry's defaults). */
export function localContrastOf(recipe: Recipe): LocalContrastStep {
    return recipe.steps.find((s) => s.kind === 'localContrast') ?? LOCAL_CONTRAST_IDENTITY;
}
