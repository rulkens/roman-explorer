import type { SkyEdge } from '../../@types/stack/SkyEdge';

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
 * Each node's offset, and its degree (the samples it shares): the weighted least-squares solve of `edges`, one node per connected component pinned
 * at 0 (the Laplacian is singular along each component's constant), then shifted so the component's
 * offsets, weighted by each node's shared samples, sum to 0. A node on no edge gets 0.
 */
export function solveSkyEdges(count: number, edges: readonly SkyEdge[]) {
    const parent = Array.from({ length: count }, (_, i) => i);
    const root = (i: number): number => (parent[i] === i ? i : (parent[i] = root(parent[i])));
    for (const { a, b } of edges) parent[root(a)] = root(b);
    const offsets = new Array<number>(count).fill(0);
    const degrees = new Array<number>(count).fill(0);
    const members = new Map<number, number[]>();
    for (let i = 0; i < count; i++) members.set(root(i), [...(members.get(root(i)) ?? []), i]);
    for (const nodes of members.values()) {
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
        const x = size > 0 ? solve(lhs, rhs) : [];
        let [sum, weight] = [0, 0];
        nodes.forEach((n, i) => {
            const w = degrees[n];
            offsets[n] = i === 0 ? 0 : x[i - 1];
            [sum, weight] = [sum + w * offsets[n], weight + w];
        });
        if (weight > 0) for (const n of nodes) offsets[n] -= sum / weight;
    }
    return { offsets, degrees };
}
