import type { ProcessingRecipe } from '@roman-explorer/shared/@types/processingRecipe/ProcessingRecipe';
import type { LocalContrastStep } from '@roman-explorer/shared/@types/processingRecipe/steps/LocalContrastStep';
import { LOCAL_CONTRAST_IDENTITY } from './display.constants';

/** The processing recipe's local contrast step, or the identity when it has none (not the registry's defaults). */
export function localContrastOf(processingRecipe: ProcessingRecipe): LocalContrastStep {
    return (
        processingRecipe.steps.find((s) => s.kind === 'localContrast') ?? LOCAL_CONTRAST_IDENTITY
    );
}
