import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import { linearise } from './linearise';

/**
 * Linear RGB weights, one per colour group, scaled so each component sums to 1 across groups (a flat spectrum reads
 * white). A component no group feeds is synthesised first: each group gives it the mean of its own fed components, so
 * a blue + red pair draws a bicolour with a mean green, not magenta, and one fed channel draws grey.
 */
export function balanceWeights(colours: Vec3[]): Vec3[] {
    const totals = (cs: Vec3[]) => [0, 1, 2].map((k) => cs.reduce((s, c) => s + c[k], 0));
    const lin = colours.map(linearise);
    const fed = totals(lin).map((t) => t > 0);
    const fedCount = fed.filter(Boolean).length;
    const filled = lin.map((c) => {
        const mean = fedCount ? c.reduce((s, v, k) => (fed[k] ? s + v : s), 0) / fedCount : 0;
        return c.map((v, k) => (fed[k] ? v : mean)) as Vec3;
    });
    const total = totals(filled);
    return filled.map((c) => c.map((v, k) => (total[k] > 0 ? v / total[k] : 0)) as Vec3);
}
