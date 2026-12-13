import type { Step } from '@roman-explorer/shared/@types/processingRecipe/Step';
import type { ProcessingRecipeIssue } from './ProcessingRecipeIssue';

/**
 * One cross-step rule of a processing recipe (PROCESSING_RECIPE_RULES): the issue the steps break, or null.
 * The issue's `step` is the index in the given list, else null.
 */
export type ProcessingRecipeRule = (steps: Step[]) => ProcessingRecipeIssue | null;
