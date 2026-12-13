import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import { linearise } from './linearise';

/**
 * Linear RGB weights, one per colour group, scaled so each component sums to 1 across groups (a flat spectrum reads
 * white). A component no group feeds stays 0 rather than dividing by zero, so a blue + red pair gives magenta-white.
 */
export function balanceWeights(colours: Vec3[]): Vec3[] {
    const lin = colours.map(linearise);
    const total = [0, 1, 2].map((k) => lin.reduce((s, c) => s + c[k], 0));
    return lin.map((c) => [0, 1, 2].map((k) => (total[k] > 0 ? c[k] / total[k] : 0)) as Vec3);
}
