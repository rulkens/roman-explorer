import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';

/**
 * One mixed filter as the GPU draws it.
 * `group` indexes `MosaicDisplay.groupWeights` (its colour group's pass).
 * `luminance` is the layer's weight in the luminance target, which its group pass also sums into; 0 = none.
 * `sky` and `spread` are in MJy/sr.
 * `measured` is false until the filter's pooled stats exist; till then it draws nothing.
 * `sigmas` is the filter's pooled σ per level (sigmaMedians, MJy/sr).
 * A level without σ is NaN; `sigmas` is empty before any is pooled.
 */
export type LayerParams = {
    filter: FilterId;
    group: number;
    luminance: number;
    sky: number;
    spread: number;
    gain: number;
    measured: boolean;
    sigmas: number[];
};
