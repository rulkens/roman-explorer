import type { LocalContrastStep } from '@roman-explorer/shared/@types/recipe/steps/LocalContrastStep';
import type { RootState } from '../../../@types/store/RootState';
import { localContrastOf } from '../../../utils/display/localContrastOf';

export function selectLocalContrast({ recipe }: RootState): LocalContrastStep {
    return localContrastOf(recipe.current);
}
