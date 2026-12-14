import type { VisitStack } from '../../@types/stack/VisitStack';
import { CONTEXT_PLANE_BITS } from './stack.constants';

/**
 * Adds one visit to `stack` in place: x is `data` less the mean of `offsets` over the pixel's inputs (an
 * input past `offsets` counts 0); a NaN or a weight of 0 adds nothing. `context` is `planes` planes of the image.
 */
export function addVisit(
    stack: VisitStack,
    data: Float32Array,
    weight: Float32Array,
    context: Uint32Array,
    planes: number,
    offsets: readonly number[],
): void {
    const n = data.length;
    // Neighbouring pixels mostly share their inputs, so the last single-plane mean is kept.
    let [lastBits, lastMean] = [-1, 0];
    for (let p = 0; p < n; p++) {
        const w = weight[p];
        const x = data[p];
        if (!(w > 0) || x !== x) continue;
        let mean = 0;
        if (planes === 1 && context[p] === lastBits) mean = lastMean;
        else {
            let [sum, count] = [0, 0];
            for (let plane = 0; plane < planes; plane++) {
                for (let bits = context[plane * n + p]; bits !== 0; bits &= bits - 1) {
                    sum += offsets[plane * CONTEXT_PLANE_BITS + 31 - Math.clz32(bits & -bits)] ?? 0;
                    count++;
                }
            }
            mean = count ? sum / count : 0;
            if (planes === 1) [lastBits, lastMean] = [context[p], mean];
        }
        stack.sum[p] += w * (x - mean);
        stack.weight[p] += w;
    }
}
