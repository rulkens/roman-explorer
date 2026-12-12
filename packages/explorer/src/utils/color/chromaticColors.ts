import type { FilterColor } from '../../@types/color/FilterColor';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import { SHORTEST_FILTER_HUE_DEGREES } from './color.constants';

/** Full-saturation, full-value HSV to RGB: the hue picks which two channels are lit. */
function hueToRgb(hueDegrees: number): Vec3 {
    const sector = hueDegrees / 60;
    const rise = 1 - Math.abs((sector % 2) - 1);
    const lit: Vec3[] = [
        [1, rise, 0],
        [rise, 1, 0],
        [0, 1, rise],
        [0, rise, 1],
        [rise, 0, 1],
        [1, 0, rise],
    ];
    return lit[Math.min(Math.floor(sector), 5)];
}

export function chromaticColors(filters: string[]): FilterColor[] {
    const last = filters.length - 1;
    return filters.map((filter, i) => ({
        filter,
        color: last === 0 ? [1, 1, 1] : hueToRgb(SHORTEST_FILTER_HUE_DEGREES * (1 - i / last)),
    }));
}
