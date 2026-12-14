import type { PairOffset } from '../../@types/levels/PairOffset';
import { PAIR_SIGMA_FLOOR } from './seams.constants';
import { solveDense } from './solveDense';

/**
 * Weighted least-squares o_a - o_b = offset, solved per connected group. Each pair weighs 1/σ²: neighbours that
 * differ in gain (bright nebula, visit stacks) read a big, noisy step whose loops do not close, and unweighted
 * they spread that misclosure onto faint borders, where it shows. The weighted graph Laplacian is singular (a
 * constant shifts every o); adding the all-ones matrix is invertible and, because the right-hand side sums to 0,
 * its solution has zero sum, which is the zero-mean gauge.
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
                const w = Math.max(p.sigma, PAIR_SIGMA_FLOOR) ** -2;
                m[i][i] += w;
                m[j][j] += w;
                m[i][j] -= w;
                m[j][i] -= w;
                rhs[i] += w * p.offset;
                rhs[j] -= w * p.offset;
            }
        }
        solveDense(m, rhs).forEach((x, i) => (result[group[i]] = x + 0));
    }
    return result;
}
