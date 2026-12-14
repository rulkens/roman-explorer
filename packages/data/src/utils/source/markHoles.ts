import type { LevelImage } from '../../@types/levels/LevelImage';
import type { HoleRule } from '../../@types/source/HoleRule';
import { enclosedIslands } from './enclosedIslands';
import { MASK_FILLED, MASK_SATURATED } from './source.constants';

/**
 * The hole pass's mask of `image`: each enclosed NaN island takes the first rule its rim median reaches. A
 * saturated island's pixels get MASK_SATURATED; an island within its rule's `maxPx` gets MASK_FILLED, for
 * `fillHoles`. A saturated island over the cap is written +Infinity in place; any other NaN stays NaN.
 * Edge-joined NaN is no coverage and keeps mask 0.
 * A pixel under `floor` (`skyFloor`) is a cold-pixel defect, written NaN first so it is classified like any
 * other hole; Fornax A's core held them down to −3270 MJy/sr, where they drew black.
 */
export function markHoles(
    image: LevelImage,
    rules: readonly HoleRule[],
    floor: number,
): Uint8Array {
    for (let p = 0; p < image.data.length; p++) if (image.data[p] < floor) image.data[p] = NaN;
    const mask = new Uint8Array(image.width * image.height);
    for (const { pixels, rim } of enclosedIslands(image)) {
        // Ringed by +Infinity alone, it lies inside a saturated core; with no finite rim, nothing can fill it.
        const near = (p: number) => [p - 1, p + 1, p - image.width, p + image.width];
        const inCore =
            !rim.length && pixels.some((p) => near(p).some((q) => image.data[q] === Infinity));
        if (inCore) {
            for (const p of pixels) {
                mask[p] = MASK_SATURATED;
                image.data[p] = Infinity;
            }
            continue;
        }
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
