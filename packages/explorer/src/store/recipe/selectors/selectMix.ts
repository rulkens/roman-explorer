import type { MixLayer } from '@roman-explorer/shared/@types/recipe/MixLayer';
import type { RootState } from '../../../@types/store/RootState';

/** The recipe's whole mix, null for the area's default; an area shows `mixFor(coverage, mix)`. */
export function selectMix({ recipe }: RootState): MixLayer[] | null {
    return recipe.current.mix;
}
