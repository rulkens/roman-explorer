import type { PooledPair } from '../../../@types/gains/PooledPair';
import { GAIN_CV_FOLDS } from './gains.constants';
import { solveGains } from './solveGains';

/**
 * Each pair's misfit to gains solved without it: folds by pair i % `folds` in `a|b` order (the same
 * folds every run), each solved from the others. A held-out pair whose keys share a training group
 * gives c = d − ln g_a + ln g_b and its pull c·√w, which is N(0, 1) when w is an honest inverse variance.
 */
export function crossValidate(pairs: readonly PooledPair[], folds = GAIN_CV_FOLDS) {
    const sorted = pairs.toSorted((p, q) => {
        const [x, y] = [`${p.a}|${p.b}`, `${q.a}|${q.b}`];
        return x < y ? -1 : x > y ? 1 : 0;
    });
    const corrected: number[] = [];
    const pulls: number[] = [];
    for (let fold = 0; fold < folds; fold++) {
        const { gains, groupOf } = solveGains(sorted.filter((_, i) => i % folds !== fold));
        sorted.forEach(({ a, b, d, w }, i) => {
            if (i % folds !== fold || groupOf[a] === undefined || groupOf[a] !== groupOf[b]) return;
            const c = d - Math.log(gains[a]) + Math.log(gains[b]);
            corrected.push(c);
            pulls.push(c * Math.sqrt(w));
        });
    }
    return { corrected, pulls };
}
