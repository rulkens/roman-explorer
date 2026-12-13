import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { RootState } from '../../../@types/store/RootState';
import { luminanceFilter } from '../../../utils/recipe/luminanceFilter';

export function selectLuminanceFilter({ recipe }: RootState): FilterId | null {
    return luminanceFilter(recipe.current);
}
