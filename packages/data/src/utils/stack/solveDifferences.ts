import type { DifferenceEdge } from '../../@types/stack/DifferenceEdge';
import { solveLinear } from './solveLinear';

/**
 * Each node's value, its degree (the summed weight of its edges), its connected component (`group`,
 * numbered from 0 in order of each component's lowest node) and the count of components: the weighted least-squares solve of `edges`, one node per component
 * pinned at 0 (the Laplacian is singular along each component's constant), then shifted so the
 * component's values, weighted by each node's degree, sum to 0 (the gauge). A node on no edge gets 0.
 */
export function solveDifferences(count: number, edges: readonly DifferenceEdge[]) {
    const parent = Array.from({ length: count }, (_, i) => i);
    const root = (i: number): number => (parent[i] === i ? i : (parent[i] = root(parent[i])));
    for (const { a, b } of edges) parent[root(a)] = root(b);
    const values = new Array<number>(count).fill(0);
    const degrees = new Array<number>(count).fill(0);
    const group = new Array<number>(count).fill(0);
    const members = new Map<number, number[]>();
    for (let i = 0; i < count; i++) members.set(root(i), [...(members.get(root(i)) ?? []), i]);
    for (const [id, nodes] of [...members.values()].entries()) {
        for (const n of nodes) group[n] = id;
        const at = new Map(nodes.map((n, i) => [n, i - 1])); // the first node is pinned: index −1
        const size = nodes.length - 1;
        const lhs = Array.from({ length: size }, () => new Array<number>(size).fill(0));
        const rhs = new Array<number>(size).fill(0);
        for (const { a, b, w, d } of edges) {
            if (!at.has(a)) continue;
            [degrees[a], degrees[b]] = [degrees[a] + w, degrees[b] + w];
            const [i, j] = [at.get(a)!, at.get(b)!];
            if (i >= 0) [lhs[i][i], rhs[i]] = [lhs[i][i] + w, rhs[i] + w * d];
            if (j >= 0) [lhs[j][j], rhs[j]] = [lhs[j][j] + w, rhs[j] - w * d];
            if (i >= 0 && j >= 0) [lhs[i][j], lhs[j][i]] = [lhs[i][j] - w, lhs[j][i] - w];
        }
        const x = size > 0 ? solveLinear(lhs, rhs) : [];
        let [sum, weight] = [0, 0];
        nodes.forEach((n, i) => {
            const w = degrees[n];
            values[n] = i === 0 ? 0 : x[i - 1];
            [sum, weight] = [sum + w * values[n], weight + w];
        });
        if (weight > 0) for (const n of nodes) values[n] -= sum / weight;
    }
    return { values, degrees, group, components: members.size };
}
