import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';

/**
 * One mixed filter as the GPU draws it.
 * `group` indexes `MosaicDisplay.groupWeights` (its colour group's pass).
 * `group` is `'luminance'` for the luminance step's filter: its own pass, no weight.
 * `sky` and `spread` are in MJy/sr.
 * `measured` is false until the filter's pooled stats exist; till then only its preview draws.
 * `sigmas` is the filter's pooled σ per level (sigmaMedians, MJy/sr).
 * A level without σ is NaN; `sigmas` is empty before any is pooled.
 */
export type LayerParams = {
    filter: FilterId;
    group: number | 'luminance';
    sky: number;
    spread: number;
    gain: number;
    measured: boolean;
    sigmas: number[];
};
