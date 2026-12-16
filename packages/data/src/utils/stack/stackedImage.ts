import type { LevelImage } from '../../@types/levels/LevelImage';
import type { VisitStack } from '../../@types/stack/VisitStack';

/** Σ w·x / Σ w, NaN where Σ w is 0, written over the stack's `sum`: the stack is spent. */
export function stackedImage(stack: VisitStack): LevelImage {
    const { width, height, sum, weight } = stack;
    for (let p = 0; p < sum.length; p++) sum[p] = weight[p] > 0 ? sum[p] / weight[p] : NaN;
    return { width, height, data: sum };
}
