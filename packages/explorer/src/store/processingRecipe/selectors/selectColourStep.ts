import type { ColourStep } from '@roman-explorer/shared/@types/processingRecipe/steps/ColourStep';
import type { RootState } from '../../../@types/store/RootState';
import { stepOf } from '../../../utils/processingRecipe/steps/stepOf';

export function selectColourStep({ processingRecipe }: RootState): ColourStep {
    return stepOf(processingRecipe.current, 'colour');
}
