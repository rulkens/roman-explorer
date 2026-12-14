import type { VisitOffsets } from '../../@types/stack/VisitOffsets';
import type { VisitStack } from '../../@types/stack/VisitStack';
import { comboLookup } from '../context/comboLookup';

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
    const combos = new Map<string, number>(offsets.combos);
    const offsetOf = comboLookup(context, planes, n, (key, inputs) => {
        const known = combos.get(key);
        if (known !== undefined) return known;
        const sum = inputs.reduce((s, i) => s + (offsets.inputs[i] ?? offsets.mean), 0);
        return inputs.length ? sum / inputs.length : offsets.mean;
    });
    for (let p = 0; p < n; p++) {
        const w = weight[p];
        const x = data[p];
        if (!(w > 0) || x !== x) continue;
        const offset = offsetOf(p);
        stack.sum[p] += w * (x - offset);
        stack.weight[p] += w;
    }
}
