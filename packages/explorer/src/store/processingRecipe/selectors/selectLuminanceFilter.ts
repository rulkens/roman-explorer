import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { RootState } from '../../../@types/store/RootState';
import { luminanceFilter } from '../../../utils/processingRecipe/luminanceFilter';

export function selectLuminanceFilter({ processingRecipe }: RootState): FilterId | null {
    return luminanceFilter(processingRecipe.current);
}
