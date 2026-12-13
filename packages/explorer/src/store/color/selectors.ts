import type { MixLayer } from '../../@types/color/MixLayer';
import type { RootState } from '../../@types/store/RootState';

export function selectMix({ color }: RootState): MixLayer[] | null {
    return color.mix;
}
