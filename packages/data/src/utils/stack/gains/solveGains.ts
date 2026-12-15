import type { PooledPair } from '../../../@types/gains/PooledPair';
import { solveDifferences } from '../solveDifferences';

/**
 * Each key's gain exp(x): the weighted least squares of the accepted pooled pairs ln g_a − ln g_b = d,
 * with a zero degree-weighted mean ln g per connected group (the gauge: only ratios within a group
 * are measured). `groupOf` names each key's group.
 */
export function solveGains(pairs: readonly PooledPair[]) {
    const keys = [...new Set(pairs.flatMap(({ a, b }) => [a, b]))].sort();
    const node = new Map(keys.map((key, i) => [key, i]));
    const edges = pairs.map(({ a, b, d, w }) => ({
        a: node.get(a)!,
        b: node.get(b)!,
        d,
        w,
    }));
    const { values, group, components } = solveDifferences(keys.length, edges);
    const gains = Object.fromEntries(keys.map((key, i) => [key, Math.exp(values[i])]));
    const groupOf = Object.fromEntries(keys.map((key, i) => [key, group[i]]));
    return { gains, groupOf, groups: components };
}
