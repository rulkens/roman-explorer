import type { GainBin } from '../../../@types/gains/GainBin';
import type { GainObservation } from '../../../@types/gains/GainObservation';
import type { GainRejection } from '../../../@types/gains/GainRejection';
import type { PooledPair } from '../../../@types/gains/PooledPair';
import {
    GAIN_BIN_FLOOR,
    GAIN_MAX_CHI2,
    GAIN_MAX_LOG_RATIO,
    GAIN_MIN_LEVER,
    GAIN_REFITS,
} from './gains.constants';

/** Each bin's weight at slope s, and its x and y less its cell's weighted means (the cell's offset). */
function centred(cells: GainBin[][], s: number) {
    return cells.flatMap((bins) => {
        // The effective variance of y − s·x: both medians' errors, plus the relative floor on y.
        const w = bins.map(
            ({ y, ex, ey }) => 1 / (ey ** 2 + (s * ex) ** 2 + (GAIN_BIN_FLOOR * y) ** 2),
        );
        const total = w.reduce((sum, wi) => sum + wi, 0);
        const mx = bins.reduce((sum, bin, i) => sum + w[i] * bin.x, 0) / total;
        const my = bins.reduce((sum, bin, i) => sum + w[i] * bin.y, 0) / total;
        return bins.map((bin, i) => ({ w: w[i], x: bin.x - mx, y: bin.y - my }));
    });
}

/** The weighted least-squares slope through the origin of centred points. */
function slopeOf(points: ReturnType<typeof centred>) {
    return (
        points.reduce((sum, p) => sum + p.w * p.x * p.y, 0) /
        points.reduce((sum, p) => sum + p.w * p.x ** 2, 0)
    );
}

/**
 * One key pair's scale over all its cells: y = s·x + c_o, one free offset c_o per observation (the
 * sky), one shared slope s, fitted by weighted least squares on the per-cell centred bins. A cell of
 * one bin only measures its own offset, so it adds nothing. σ_s takes the scatter when χ²_red > 1.
 * The gate refuses, in order: dof < 1, a short lever, s ≤ 0, χ²_red past GAIN_MAX_CHI2, a ratio past
 * GAIN_MAX_LOG_RATIO. All observations share one a and b.
 */
export function poolKeyPair(observations: readonly GainObservation[]): PooledPair | GainRejection {
    const { a, b } = observations[0];
    const cells = observations.map(({ bins }) => bins).filter((bins) => bins.length > 1);
    let points = centred(cells, 1);
    let s = slopeOf(points);
    for (let refit = 0; refit < GAIN_REFITS; refit++) {
        points = centred(cells, s);
        s = slopeOf(points);
    }
    const sxx = points.reduce((sum, p) => sum + p.w * p.x ** 2, 0);
    const dof = points.length - cells.length - 1;
    const chi2 = points.reduce((sum, p) => sum + p.w * (p.y - s * p.x) ** 2, 0) / dof;
    const d = Math.log(s);
    const pooled = { a, b, d, w: (s * s * sxx) / Math.max(1, chi2), cells: cells.length, chi2 };
    const xs = cells.flat().map(({ x }) => x);
    // Negated comparisons, so a NaN rejects too.
    const reason: GainRejection['reason'] | undefined = !(dof >= 1)
        ? 'bins'
        : !(Math.max(...xs) >= GAIN_MIN_LEVER * Math.min(...xs))
          ? 'lever'
          : !(s > 0)
            ? 'slope'
            : !(chi2 <= GAIN_MAX_CHI2)
              ? 'scatter'
              : !(Math.abs(d) <= GAIN_MAX_LOG_RATIO)
                ? 'ratio'
                : undefined;
    return reason ? { ...pooled, reason } : pooled;
}
