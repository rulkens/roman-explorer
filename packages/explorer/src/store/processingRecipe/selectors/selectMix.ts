import type { MixLayer } from '@roman-explorer/shared/@types/processingRecipe/MixLayer';
import type { RootState } from '../../../@types/store/RootState';

/** The recipe's whole mix, null for the area's default; an area shows `mixFor(coverage, mix)`. */
export function selectMix({ processingRecipe }: RootState): MixLayer[] | null {
    return processingRecipe.current.mix;
}
