import type { LevelImage } from '../../@types/levels/LevelImage';
import { enclosedIslands } from './enclosedIslands';
import { SATURATED_RIM_MIN } from './source.constants';

/**
 * Indices (ascending) of the NaN pixels that are saturated, not missing. A coadd writes NaN for no coverage (the
 * NaN joined to the image edge), for saturated star cores, and for masked pixels; a core sits in bright wings,
 * so an enclosed island counts when the median of its finite rim reaches SATURATED_RIM_MIN.
 */
export function saturatedPixels(image: LevelImage): number[] {
    const saturated: number[] = [];
    for (const { pixels, rim } of enclosedIslands(image)) {
        const values = rim.map((q) => image.data[q]).sort((a, b) => a - b);
        const median = values[values.length >> 1]; // undefined: no finite rim
        if (median >= SATURATED_RIM_MIN) saturated.push(...pixels);
    }
    return saturated.sort((a, b) => a - b);
}
