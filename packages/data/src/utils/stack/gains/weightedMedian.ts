/** The value where the cumulative weight first reaches half the total; NaN for no values. */
export function weightedMedian(values: readonly number[], weights: readonly number[]): number {
    const order = values.map((_, i) => i).sort((i, j) => values[i] - values[j]);
    const half = weights.reduce((sum, w) => sum + w, 0) / 2;
    let seen = 0;
    for (const i of order) {
        seen += weights[i];
        if (seen >= half) return values[i];
    }
    return NaN;
}
