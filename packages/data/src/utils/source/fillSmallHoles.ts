import type { LevelImage } from '../../@types/levels/LevelImage';
import { enclosedIslands } from './enclosedIslands';

/**
 * Fills, in place, every 4-connected NaN island of at most `maxPx` pixels that touches no image edge with the
 * mean of its finite rim, and returns how many pixels it filled. Single-filter drizzle dropouts are such
 * islands; left NaN, they show as coloured grain once the filters are composited.
 * Runs after `saturatedPixels` has set cores to +Infinity: an Infinity rim pixel is not averaged, and an island
 * whose rim is all Infinity stays NaN. Edge-joined NaN (no coverage) and larger islands stay no data.
 */
export function fillSmallHoles(image: LevelImage, maxPx: number): number {
    const { data } = image;
    let filled = 0;
    for (const { pixels, rim } of enclosedIslands(image)) {
        if (pixels.length > maxPx || rim.length === 0) continue;
        let sum = 0;
        for (const q of rim) sum += data[q];
        for (const p of pixels) data[p] = sum / rim.length;
        filled += pixels.length;
    }
    return filled;
}
