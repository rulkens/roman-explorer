import type { SkyEdge } from '../../@types/stack/SkyEdge';
import type { SkyMatch } from '../../@types/stack/SkyMatch';
import type { SkySamples } from '../../@types/stack/SkySamples';
import type { VisitOffsets } from '../../@types/stack/VisitOffsets';
import { median } from '../noise/median';
import { NODE_KEY_BASE, SKY_TIE_WEIGHT } from './stack.constants';
import { solveSkyEdges } from './solveSkyEdges';

/**
 * Each visit's offsets, one per input combination: for every pair of (visit, combination) nodes sharing at
 * least `minShared` samples, d = median(x_a − x_b); the least-squares solve of o_a − o_b = d, each equation
 * weighted by its shared count, with each connected component's offsets, weighted by the samples each node
 * shares, summing to 0; each visit's combinations are tied together weakly (`SKY_TIE_WEIGHT`), so a component
 * split never puts a step inside one visit. A visit's input has its single-input node's offset, else the visit's mean (0 when
 * nothing matched), for the combinations that matched nothing.
 * Per combination, not per visit: in Orion 083m06x39y58 F158, visit 006's input 2 sits 2.7 MJy/sr under all
 * three inputs of visit 003 while its input 4 sits within 0.09 of them, and its pixels of inputs 0, 2 and 4
 * sit 2 MJy/sr off the mean of those three inputs' offsets (drizzle weights each input per pixel). Zero-sum,
 * not anchored on the first visit: there the first visit is the outlier.
 */
export function skyOffsets(samples: readonly SkySamples[], minShared: number): SkyMatch {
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
    // Each visit's nodes, chained by a weak tie: one visit's matched combinations never float apart.
    const byVisit = new Map<number, number[]>();
    for (const [key, n] of nodeOf) {
        const visit = Math.floor(key / NODE_KEY_BASE);
        byVisit.set(visit, [...(byVisit.get(visit) ?? []), n]);
    }
    for (const nodes of byVisit.values())
        for (let i = 1; i < nodes.length; i++)
            edges.push({ a: nodes[i - 1], b: nodes[i], w: SKY_TIE_WEIGHT, d: 0 });
    const { offsets, degrees, components } = solveSkyEdges(nodeOf.size, edges);
    const visits = samples.map((s, visit): VisitOffsets => {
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
    return { visits, components };
}
