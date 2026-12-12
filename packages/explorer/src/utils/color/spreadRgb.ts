import type { Rgb } from '../../@types/color/Rgb';

/** Longest filter to red, shortest to blue. `filters` is sorted by wavelength and non-empty. */
export function spreadRgb(filters: string[]): Rgb {
    return {
        r: filters[filters.length - 1],
        g: filters[Math.floor(filters.length / 2)],
        b: filters[0],
    };
}
