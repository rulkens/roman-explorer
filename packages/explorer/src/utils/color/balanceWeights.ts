import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import { linearise } from './linearise';

/**
 * Linear per-filter RGB weights scaled so each component sums to 1 across filters (a flat spectrum reads white).
 * A component no filter feeds stays 0 rather than dividing by zero, so a blue + red pair gives magenta-white.
 */
export function balanceWeights(colours: Record<FilterId, Vec3>): Record<FilterId, Vec3> {
    const lin = Object.entries(colours).map(([id, c]) => [id, linearise(c)] as const);
    const total = [0, 1, 2].map((k) => lin.reduce((s, [, c]) => s + c[k], 0));
    const scale = (c: Vec3): Vec3 =>
        [0, 1, 2].map((k) => (total[k] > 0 ? c[k] / total[k] : 0)) as Vec3;
    return Object.fromEntries(lin.map(([id, c]) => [id, scale(c)]));
}
