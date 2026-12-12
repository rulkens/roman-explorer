import type { PairOffset } from '../../@types/overlay/PairOffset';

/** Solve the dense system m x = rhs in place by Gaussian elimination with partial pivoting. */
function solveDense(m: number[][], rhs: number[]): number[] {
    const n = rhs.length;
    for (let c = 0; c < n; c++) {
        let p = c;
        for (let r = c + 1; r < n; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r;
        [m[c], m[p]] = [m[p], m[c]];
        [rhs[c], rhs[p]] = [rhs[p], rhs[c]];
        for (let r = c + 1; r < n; r++) {
            const f = m[r][c] / m[c][c];
            for (let k = c; k < n; k++) m[r][k] -= f * m[c][k];
            rhs[r] -= f * rhs[c];
        }
    }
    const x = new Array<number>(n).fill(0);
    for (let r = n - 1; r >= 0; r--) {
        let s = rhs[r];
        for (let k = r + 1; k < n; k++) s -= m[r][k] * x[k];
        x[r] = s / m[r][r];
    }
    return x;
}

/**
 * Least-squares o_a - o_b = offset, solved per connected group (at most 16 tiles). The graph Laplacian is
 * singular (a constant shifts every o); adding the all-ones matrix is invertible and, because the right-hand
 * side sums to 0, its solution has zero sum, which is the zero-mean gauge.
 */
export function solveOffsets(pairs: PairOffset[]): Record<string, number> {
    const links = new Map<string, PairOffset[]>();
    for (const p of pairs) {
        for (const name of [p.a, p.b]) links.set(name, [...(links.get(name) ?? []), p]);
    }
    const result: Record<string, number> = {};
    for (const start of links.keys()) {
        if (start in result) continue;
        const group = [start];
        for (let i = 0; i < group.length; i++) {
            for (const p of links.get(group[i])!)
                for (const n of [p.a, p.b]) if (!group.includes(n)) group.push(n);
        }
        const idx = new Map(group.map((name, i) => [name, i]));
        const n = group.length;
        const m = Array.from({ length: n }, () => new Array<number>(n).fill(1));
        const rhs = new Array<number>(n).fill(0);
        for (const name of group) {
            for (const p of links.get(name)!) {
                if (p.a !== name) continue;
                const [i, j] = [idx.get(p.a)!, idx.get(p.b)!];
                m[i][i] += 1;
                m[j][j] += 1;
                m[i][j] -= 1;
                m[j][i] -= 1;
                rhs[i] += p.offset;
                rhs[j] -= p.offset;
            }
        }
        solveDense(m, rhs).forEach((x, i) => (result[group[i]] = x + 0));
    }
    return result;
}
