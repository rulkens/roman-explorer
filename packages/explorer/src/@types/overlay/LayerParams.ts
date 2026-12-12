import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';

/**
 * One mixed filter as the GPU draws it: `weight` linear and balanced, `sky` and `spread` in MJy/sr.
 * `measured` is false until the filter's pooled stats exist; the overlay then draws its preview only.
 */
export type LayerParams = {
    filter: FilterId;
    weight: Vec3;
    sky: number;
    spread: number;
    gain: number;
    measured: boolean;
};
