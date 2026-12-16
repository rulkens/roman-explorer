import type { ProcessingRecipe } from '@roman-explorer/shared/@types/processingRecipe/ProcessingRecipe';
import type { LocalContrastStep } from '@roman-explorer/shared/@types/processingRecipe/steps/finish/LocalContrastStep';
import { LOCAL_CONTRAST_IDENTITY } from './display.constants';
import { enabledStep } from '../processingRecipe/steps/enabledStep';

/** The processing recipe's local contrast step, or the identity while it is off (not its kept values). */
export function localContrastOf(processingRecipe: ProcessingRecipe): LocalContrastStep {
    const step = enabledStep(processingRecipe, 'localContrast');
    if (!step) return LOCAL_CONTRAST_IDENTITY;
    const { enabled: _enabled, ...params } = step;
    return params;
}
