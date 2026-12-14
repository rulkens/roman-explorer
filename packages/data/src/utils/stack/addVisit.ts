import type { VisitOffsets } from '../../@types/stack/VisitOffsets';
import type { VisitStack } from '../../@types/stack/VisitStack';
import { contextInputs } from '../context/contextInputs';
import { contextKey } from '../context/contextKey';

/**
 * Adds one visit to `stack` in place: x is `data` less the offset of the input combination that made the
 * pixel (for one never matched, the mean of its inputs' offsets; an input never sampled, or no input at
 * all, takes the visit's mean). A NaN or a weight of 0 adds nothing. `context` is `planes` planes of the image.
 */
export function addVisit(
    stack: VisitStack,
    data: Float32Array,
    weight: Float32Array,
    context: Uint32Array,
    planes: number,
    offsets: VisitOffsets,
): void {
    const n = data.length;
    const known = new Map<string, number>(offsets.combos);
    const offsetOf = (p: number) => {
        const key = contextKey(context, planes, n, p);
        let offset = known.get(key);
        if (offset === undefined) {
            const inputs = contextInputs(context, planes, n, p);
            const sum = inputs.reduce((s, i) => s + (offsets.inputs[i] ?? offsets.mean), 0);
            offset = inputs.length ? sum / inputs.length : offsets.mean;
            known.set(key, offset);
        }
        return offset;
    };
    // Neighbouring pixels mostly share their inputs: a one-plane context keeps its last offset.
    let [lastWord, lastOffset] = [-1, 0];
    for (let p = 0; p < n; p++) {
        const w = weight[p];
        const x = data[p];
        if (!(w > 0) || x !== x) continue;
        let offset = lastOffset;
        if (planes > 1 || context[p] !== lastWord) {
            offset = offsetOf(p);
            [lastWord, lastOffset] = [planes > 1 ? -1 : context[p], offset];
        }
        stack.sum[p] += w * (x - offset);
        stack.weight[p] += w;
    }
}
