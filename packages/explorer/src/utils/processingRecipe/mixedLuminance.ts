import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { MixLayer } from '@roman-explorer/shared/@types/processingRecipe/MixLayer';

/** The luminance step's filter when `mix` holds it, else null: unmixed, the step draws nothing. */
export function mixedLuminance(luminance: FilterId | null, mix: MixLayer[]): FilterId | null {
    return mix.some((layer) => layer.filter === luminance) ? luminance : null;
}
