import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';

/**
 * One mixed filter as the GPU draws it.
 * `weight` is its RGB colour, linear and balanced; `sky` and `spread` are in MJy/sr.
 * `measured` is false until the filter's pooled stats exist; the overlay then draws its preview only.
 * `sigmas` is the filter's pooled σ per level (sigmaMedians, MJy/sr, NaN where none; empty before any).
 */
export type LayerParams = {
    filter: FilterId;
    weight: Vec3;
    sky: number;
    spread: number;
    gain: number;
    measured: boolean;
    sigmas: number[];
};
