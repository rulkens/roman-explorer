import { CURVE_KNOT_DECIMALS } from '../../../processingRecipes/steps/finish/toneStep.constants';

/** Knot `k` set to `y`, held between its neighbours (and 0–1) so the curve never falls: parseProcessingRecipe rejects one that does. */
export function moveCurveKnot(curve: readonly number[], k: number, y: number): number[] {
    const low = k > 0 ? curve[k - 1] : 0;
    const high = k < curve.length - 1 ? curve[k + 1] : 1;
    const scale = 10 ** CURVE_KNOT_DECIMALS;
    // Clamped again after rounding: a neighbour finer than the decimals (a preset's) could otherwise be crossed.
    const rounded = Math.round(Math.min(high, Math.max(low, y)) * scale) / scale;
    return curve.map((value, i) => (i === k ? Math.min(high, Math.max(low, rounded)) : value));
}
