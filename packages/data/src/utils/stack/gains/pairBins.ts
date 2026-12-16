import type { GainBin } from '../../../@types/gains/GainBin';
import { median } from '../../noise/median';
import { MAD_TO_SIGMA, MEDIAN_ERROR_FACTOR } from '../../noise/noise.constants';
import { GAIN_BIN_EDGES, GAIN_BIN_MIN_SAMPLES } from './gains.constants';

/** Median and its standard error (from 1.4826 · MAD) of one side of a bin. */
function medianWithError(values: number[]) {
    const m = median(values);
    const mad = median(values.map((v) => Math.abs(v - m)));
    return { m, e: (MEDIAN_ERROR_FACTOR * MAD_TO_SIGMA * mad) / Math.sqrt(values.length) };
}

/**
 * Two detectors' paired samples of the same sky, binned on their mean (a+b)/2 over GAIN_BIN_EDGES:
 * per bin with ≥ GAIN_BIN_MIN_SAMPLES, b's median as x and a's as y, with their standard errors.
 * Binning on the mean, not on either side, keeps each side's noise from sorting it into a bin.
 */
export function pairBins(a: ArrayLike<number>, b: ArrayLike<number>): GainBin[] {
    const bins = GAIN_BIN_EDGES.slice(1).map(() => ({ a: [] as number[], b: [] as number[] }));
    for (let i = 0; i < a.length; i++) {
        const mean = (a[i] + b[i]) / 2;
        const bin = GAIN_BIN_EDGES.findIndex(
            (edge, k) => mean >= edge && mean < GAIN_BIN_EDGES[k + 1],
        );
        if (bin < 0) continue;
        bins[bin].a.push(a[i]);
        bins[bin].b.push(b[i]);
    }
    return bins
        .filter((bin) => bin.a.length >= GAIN_BIN_MIN_SAMPLES)
        .map((bin) => {
            const [x, y] = [medianWithError(bin.b), medianWithError(bin.a)];
            return { x: x.m, y: y.m, n: bin.a.length, ex: x.e, ey: y.e };
        });
}
