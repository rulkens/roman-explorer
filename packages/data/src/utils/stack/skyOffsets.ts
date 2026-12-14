import type { SkyEdge } from '../../@types/stack/SkyEdge';
import type { SkySamples } from '../../@types/stack/SkySamples';
import { sortFloats } from '../noise/sortFloats';
import { NODE_KEY_BASE } from './stack.constants';

/** The middle of `values` (the mean of the two middles when even). */
function median(values: number[]): number {
    const sorted = sortFloats(Float32Array.from(values));
    const mid = sorted.length >> 1;
    return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/** Solves the dense `a · x = b` in place by Gaussian elimination with partial pivoting. */
function solve(a: number[][], b: number[]): number[] {
    const n = b.length;
    for (let col = 0; col < n; col++) {
        let pivot = col;
        for (let row = col + 1; row < n; row++)
            if (Math.abs(a[row][col]) > Math.abs(a[pivot][col])) pivot = row;
        [a[col], a[pivot]] = [a[pivot], a[col]];
        [b[col], b[pivot]] = [b[pivot], b[col]];
        for (let row = col + 1; row < n; row++) {
            const f = a[row][col] / a[col][col];
            for (let k = col; k < n; k++) a[row][k] -= f * a[col][k];
            b[row] -= f * b[col];
        }
    }
    const x = new Array<number>(n).fill(0);
    for (let row = n - 1; row >= 0; row--) {
        let sum = b[row];
        for (let k = row + 1; k < n; k++) sum -= a[row][k] * x[k];
        x[row] = sum / a[row][row];
    }
    return x;
}

/**
 * Each node's offset: the weighted least-squares solve of `edges`, one node per connected component pinned
 * at 0 (the Laplacian is singular along each component's constant), then shifted so the component's
 * offsets, weighted by each node's shared samples, sum to 0. A node on no edge gets 0.
 */
function solveComponents(count: number, edges: readonly SkyEdge[]): number[] {
    const parent = Array.from({ length: count }, (_, i) => i);
    const root = (i: number): number => (parent[i] === i ? i : (parent[i] = root(parent[i])));
    for (const { a, b } of edges) parent[root(a)] = root(b);
    const offsets = new Array<number>(count).fill(0);
    const members = new Map<number, number[]>();
    for (let i = 0; i < count; i++) members.set(root(i), [...(members.get(root(i)) ?? []), i]);
    for (const nodes of members.values()) {
        const at = new Map(nodes.map((n, i) => [n, i - 1])); // the first node is pinned: index −1
        const size = nodes.length - 1;
        const lhs = Array.from({ length: size }, () => new Array<number>(size).fill(0));
        const rhs = new Array<number>(size).fill(0);
        const degree = new Map<number, number>();
        for (const { a, b, w, d } of edges) {
            if (!at.has(a)) continue;
            degree.set(a, (degree.get(a) ?? 0) + w);
            degree.set(b, (degree.get(b) ?? 0) + w);
            const [i, j] = [at.get(a)!, at.get(b)!];
            if (i >= 0) [lhs[i][i], rhs[i]] = [lhs[i][i] + w, rhs[i] + w * d];
            if (j >= 0) [lhs[j][j], rhs[j]] = [lhs[j][j] + w, rhs[j] - w * d];
            if (i >= 0 && j >= 0) [lhs[i][j], lhs[j][i]] = [lhs[i][j] - w, lhs[j][i] - w];
        }
        const x = size > 0 ? solve(lhs, rhs) : [];
        let [sum, weight] = [0, 0];
        nodes.forEach((n, i) => {
            const w = degree.get(n) ?? 0;
            offsets[n] = i === 0 ? 0 : x[i - 1];
            [sum, weight] = [sum + w * offsets[n], weight + w];
        });
        if (weight > 0) for (const n of nodes) offsets[n] -= sum / weight;
    }
    return offsets;
}

/**
 * MJy/sr to subtract from each visit's input: `offsets[visit][input]`. For every pair of (visit, input) nodes
 * sharing at least `minShared` samples, d = median(x_a − x_b); the least-squares solve of o_a − o_b = d, each
 * equation weighted by its shared count, with each connected component's offsets, weighted by the samples each
 * node shares, summing to 0. An input that shares too few samples gets 0.
 * Per input, not per visit: in Orion 083m06x39y58 F158, visit 006's input 2 sits 2.7 MJy/sr under all three
 * inputs of visit 003, while its input 4 sits within 0.09 of them. Zero-sum, not anchored on the first visit:
 * there the first visit is the outlier.
 */
export function skyOffsets(samples: readonly SkySamples[], minShared: number): number[][] {
    const edges: SkyEdge[] = [];
    const nodeOf = new Map<number, number>(); // visit * NODE_KEY_BASE + input -> node
    const node = (visit: number, input: number) => {
        const key = visit * NODE_KEY_BASE + input;
        if (!nodeOf.has(key)) nodeOf.set(key, nodeOf.size);
        return nodeOf.get(key)!;
    };
    for (let va = 0; va < samples.length; va++) {
        for (let vb = va + 1; vb < samples.length; vb++) {
            const [sa, sb] = [samples[va], samples[vb]];
            const diffs = new Map<number, number[]>(); // input a * NODE_KEY_BASE + input b -> x_a − x_b
            for (let i = 0, j = 0; i < sa.pixels.length && j < sb.pixels.length;) {
                if (sa.pixels[i] < sb.pixels[j]) i++;
                else if (sa.pixels[i] > sb.pixels[j]) j++;
                else {
                    const key = sa.inputs[i] * NODE_KEY_BASE + sb.inputs[j];
                    const list = diffs.get(key);
                    const d = sa.values[i++] - sb.values[j++];
                    if (list) list.push(d);
                    else diffs.set(key, [d]);
                }
            }
            for (const [key, list] of diffs) {
                if (list.length < minShared) continue;
                const [ia, ib] = [Math.floor(key / NODE_KEY_BASE), key % NODE_KEY_BASE];
                edges.push({ a: node(va, ia), b: node(vb, ib), w: list.length, d: median(list) });
            }
        }
    }
    const solved = solveComponents(nodeOf.size, edges);
    return samples.map((s, visit) => {
        const offsets = new Array<number>(s.inputs.reduce((m, i) => Math.max(m, i + 1), 0)).fill(0);
        for (const [key, n] of nodeOf)
            if (Math.floor(key / NODE_KEY_BASE) === visit) offsets[key % NODE_KEY_BASE] = solved[n];
        return offsets;
    });
}
