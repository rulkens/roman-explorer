import type { GainRejection } from '../../../@types/gains/GainRejection';
import type { PairRatio } from '../../../@types/gains/PairRatio';
import { median } from '../../noise/median';
import { MAD_TO_SIGMA } from '../../noise/noise.constants';
import {
    GAIN_BIN_EDGES,
    GAIN_BIN_MIN_SAMPLES,
    GAIN_MAX_LOG_RATIO,
    GAIN_MAX_SCATTER,
    GAIN_MIN_BINS,
    GAIN_MIN_LEVER,
} from './gains.constants';

/**
 * The scale between two detectors' samples of the same sky: the slope of a's binned medians
 * against b's, weighted by bin counts. The line's intercept c takes up the sky offset, so the
 * slope reads only the scale. A gain is one scale: each bin's ln((y − c) / x) must agree, near 0.
 */
export function pairRatio(a: ArrayLike<number>, b: ArrayLike<number>): PairRatio | GainRejection {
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
    const used = bins.filter((bin) => bin.a.length >= GAIN_BIN_MIN_SAMPLES);
    if (used.length < GAIN_MIN_BINS) return { reason: 'bins' };
    const points = used.map((bin) => ({ x: median(bin.b), y: median(bin.a), n: bin.a.length }));
    const xs = points.map((p) => p.x);
    // Negated, so a NaN or a non-positive x rejects too.
    if (!(Math.max(...xs) >= GAIN_MIN_LEVER * Math.min(...xs))) return { reason: 'lever' };
    const w = points.reduce((sum, p) => sum + p.n, 0);
    const mx = points.reduce((sum, p) => sum + p.n * p.x, 0) / w;
    const my = points.reduce((sum, p) => sum + p.n * p.y, 0) / w;
    const sxx = points.reduce((sum, p) => sum + p.n * (p.x - mx) ** 2, 0);
    const sxy = points.reduce((sum, p) => sum + p.n * (p.x - mx) * (p.y - my), 0);
    const slope = sxy / sxx;
    const c = my - slope * mx;
    if (!(slope > 0) || points.some((p) => !(p.y - c > 0))) return { reason: 'slope' };
    // Pure scale plus offset gives every r = ln slope; a curved a(b) spreads them.
    const r = points.map((p) => Math.log((p.y - c) / p.x));
    const m = median(r);
    const scatter = MAD_TO_SIGMA * median(r.map((v) => Math.abs(v - m)));
    if (!(scatter <= GAIN_MAX_SCATTER)) return { reason: 'scatter' };
    if (!(Math.abs(m) <= GAIN_MAX_LOG_RATIO)) return { reason: 'ratio' };
    return { d: Math.log(slope), w };
}
