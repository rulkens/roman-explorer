import type { SkyEdge } from '../../@types/stack/SkyEdge';
import type { SkySamples } from '../../@types/stack/SkySamples';
import type { VisitOffsets } from '../../@types/stack/VisitOffsets';
import { sortFloats } from '../noise/sortFloats';
import { NODE_KEY_BASE } from './stack.constants';
import { solveSkyEdges } from './solveSkyEdges';

/** The middle of `values` (the mean of the two middles when even). */
function median(values: number[]): number {
    const sorted = sortFloats(Float32Array.from(values));
    const mid = sorted.length >> 1;
    return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/**
 * Each visit's offsets, one per input combination: for every pair of (visit, combination) nodes sharing at
 * least `minShared` samples, d = median(x_a − x_b); the least-squares solve of o_a − o_b = d, each equation
 * weighted by its shared count, with each connected component's offsets, weighted by the samples each node
 * shares, summing to 0. A visit's input has its single-input node's offset, else the visit's mean (0 when
 * nothing matched), for the combinations that matched nothing.
 * Per combination, not per visit: in Orion 083m06x39y58 F158, visit 006's input 2 sits 2.7 MJy/sr under all
 * three inputs of visit 003 while its input 4 sits within 0.09 of them, and its pixels of inputs 0, 2 and 4
 * sit 2 MJy/sr off the mean of those three inputs' offsets (drizzle weights each input per pixel). Zero-sum,
 * not anchored on the first visit: there the first visit is the outlier.
 */
export function skyOffsets(samples: readonly SkySamples[], minShared: number): VisitOffsets[] {
    const edges: SkyEdge[] = [];
    const nodeOf = new Map<number, number>(); // visit * NODE_KEY_BASE + combination -> node
    const node = (visit: number, combo: number) => {
        const key = visit * NODE_KEY_BASE + combo;
        if (!nodeOf.has(key)) nodeOf.set(key, nodeOf.size);
        return nodeOf.get(key)!;
    };
    for (let va = 0; va < samples.length; va++) {
        for (let vb = va + 1; vb < samples.length; vb++) {
            const [sa, sb] = [samples[va], samples[vb]];
            const diffs = new Map<number, number[]>(); // combination a * NODE_KEY_BASE + combination b -> x_a − x_b
            for (let i = 0, j = 0; i < sa.pixels.length && j < sb.pixels.length;) {
                if (sa.pixels[i] < sb.pixels[j]) i++;
                else if (sa.pixels[i] > sb.pixels[j]) j++;
                else {
                    const key = sa.combos[i] * NODE_KEY_BASE + sb.combos[j];
                    const list = diffs.get(key);
                    const d = sa.values[i++] - sb.values[j++];
                    if (list) list.push(d);
                    else diffs.set(key, [d]);
                }
            }
            for (const [key, list] of diffs) {
                if (list.length < minShared) continue;
                const [ca, cb] = [Math.floor(key / NODE_KEY_BASE), key % NODE_KEY_BASE];
                edges.push({ a: node(va, ca), b: node(vb, cb), w: list.length, d: median(list) });
            }
        }
    }
    const { offsets, degrees } = solveSkyEdges(nodeOf.size, edges);
    return samples.map((s, visit) => {
        const combos = new Map<string, number>();
        const single = new Map<number, number>();
        let [sum, weight] = [0, 0];
        for (const [key, n] of nodeOf) {
            if (Math.floor(key / NODE_KEY_BASE) !== visit) continue;
            const combo = key % NODE_KEY_BASE;
            combos.set(s.keys[combo], offsets[n]);
            if (s.inputs[combo].length === 1) single.set(s.inputs[combo][0], offsets[n]);
            [sum, weight] = [sum + degrees[n] * offsets[n], weight + degrees[n]];
        }
        const fallback = weight > 0 ? sum / weight : 0;
        const count = s.inputs.reduce((m, made) => Math.max(m, ...made.map((i) => i + 1)), 0);
        const inputs = Array.from({ length: count }, (_, i) => single.get(i) ?? fallback);
        return { combos, inputs };
    });
}
