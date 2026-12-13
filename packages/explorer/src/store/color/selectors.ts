import type { MixLayer } from '@roman-explorer/shared/@types/recipe/MixLayer';
import type { RootState } from '../../@types/store/RootState';

export function selectMix({ color }: RootState): MixLayer[] | null {
    return color.mix;
}
