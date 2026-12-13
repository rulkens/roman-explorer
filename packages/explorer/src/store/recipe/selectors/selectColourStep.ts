import type { ColourStep } from '@roman-explorer/shared/@types/recipe/steps/ColourStep';
import type { RootState } from '../../../@types/store/RootState';
import { stepOf } from '../../../utils/recipe/stepOf';

export function selectColourStep({ recipe }: RootState): ColourStep {
    return stepOf(recipe.current, 'colour');
}
