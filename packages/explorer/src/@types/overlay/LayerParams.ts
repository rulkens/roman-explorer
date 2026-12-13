import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';

/**
 * One mixed filter as the GPU draws it: `group` indexes `MosaicDisplay.groupWeights` (its colour group's pass),
 * `sky` and `spread` in MJy/sr. `measured` is false until the filter's pooled stats exist; the overlay then draws
 * its preview only. `sigmas` is the filter's pooled σ per level (sigmaMedians, MJy/sr, NaN where none; empty before any).
 */
export type LayerParams = {
    filter: FilterId;
    group: number;
    sky: number;
    spread: number;
    gain: number;
    measured: boolean;
    sigmas: number[];
};
