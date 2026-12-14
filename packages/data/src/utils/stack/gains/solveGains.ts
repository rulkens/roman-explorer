import type { GainObservation } from '../../../@types/gains/GainObservation';
import { solveDifferences } from '../solveDifferences';

/**
 * Each key's gain exp(x): the weighted least squares of the edges ln g_a − ln g_b = d, with a zero
 * degree-weighted mean ln g per connected group (the gauge: only ratios within a group are measured).
 */
export function solveGains(observations: readonly GainObservation[]) {
    const keys = [...new Set(observations.flatMap(({ a, b }) => [a, b]))].sort();
    const node = new Map(keys.map((key, i) => [key, i]));
    const edges = observations.map(({ a, b, d, w }) => ({
        a: node.get(a)!,
        b: node.get(b)!,
        d,
        w,
    }));
    const { values, components } = solveDifferences(keys.length, edges);
    const gains = Object.fromEntries(keys.map((key, i) => [key, Math.exp(values[i])]));
    return { gains, groups: components };
}
