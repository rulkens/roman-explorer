import type { LevelImage } from '../../@types/levels/LevelImage';
import type { HoleRule } from '../../@types/source/HoleRule';
import { enclosedIslands } from './enclosedIslands';
import { MASK_FILLED, MASK_SATURATED } from './source.constants';

/**
 * The hole pass's mask of `image`: each enclosed NaN island takes the first rule its rim median reaches. A
 * saturated island's pixels get MASK_SATURATED; an island within its rule's `maxPx` gets MASK_FILLED, for
 * `fillHoles`. A saturated island over the cap is written +Infinity in place; any other NaN stays NaN.
 * Edge-joined NaN is no coverage, and an island with no finite rim matches no rule: both keep mask 0.
 */
export function markHoles(image: LevelImage, rules: readonly HoleRule[]): Uint8Array {
    const mask = new Uint8Array(image.width * image.height);
    for (const { pixels, rim } of enclosedIslands(image)) {
        const values = rim.map((q) => image.data[q]).sort((a, b) => a - b);
        const median = values[values.length >> 1] ?? NaN;
        const rule = rules.find(({ rimMedianMin }) => median >= rimMedianMin);
        if (!rule) continue;
        const fill = pixels.length <= rule.maxPx;
        const bits = (rule.saturated ? MASK_SATURATED : 0) | (fill ? MASK_FILLED : 0);
        for (const p of pixels) mask[p] = bits;
        if (rule.saturated && !fill) for (const p of pixels) image.data[p] = Infinity;
    }
    return mask;
}
