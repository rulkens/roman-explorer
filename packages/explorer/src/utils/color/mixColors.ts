import type { FilterColor } from '../../@types/color/FilterColor';
import type { MixLayer } from '@roman-explorer/shared/@types/processingRecipe/MixLayer';
import { chromaticColors } from './chromaticColors';

/** Hues spread over every layer, coloured ones included, so colouring one never re-hues the others. */
export function mixColors(mix: MixLayer[]): FilterColor[] {
    const auto = chromaticColors(mix.map((layer) => layer.filter));
    return mix.map((layer, i) => ({ filter: layer.filter, color: layer.color ?? auto[i].color }));
}
