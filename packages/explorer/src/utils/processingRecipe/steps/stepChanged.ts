import type { ProcessingRecipe } from '@roman-explorer/shared/@types/processingRecipe/ProcessingRecipe';
import type { Step } from '@roman-explorer/shared/@types/processingRecipe/Step';
import { sameValue } from '../sameValue';
import { resetStep } from './resetStep';

/** Whether a reset would change `step`: its values differ from its `source`'s, whatever its switch. */
export function stepChanged(step: Step, source: ProcessingRecipe | undefined): boolean {
    return !sameValue(step, resetStep(step, source));
}
