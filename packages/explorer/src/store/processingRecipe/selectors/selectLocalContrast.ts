import type { LocalContrastStep } from '@roman-explorer/shared/@types/processingRecipe/steps/finish/LocalContrastStep';
import type { RootState } from '../../../@types/store/RootState';
import { localContrastOf } from '../../../utils/display/localContrastOf';

export function selectLocalContrast({ processingRecipe }: RootState): LocalContrastStep {
    return localContrastOf(processingRecipe.current);
}
