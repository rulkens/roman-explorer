import type { PairRatio } from '../../../@types/gains/PairRatio';
import { median } from '../../noise/median';
import {
    GAIN_BIN_EDGES,
    GAIN_BIN_MIN_SAMPLES,
    GAIN_MIN_BINS,
    GAIN_MIN_LEVER,
} from './gains.constants';

/**
 * The scale between two detectors' samples of the same sky: the slope of a's binned medians
 * against b's, weighted by bin counts. The line's intercept takes up the sky offset, so the
 * slope reads only the scale. null with too few bins, or a slope ≤ 0.
 */
export function pairRatio(a: ArrayLike<number>, b: ArrayLike<number>): PairRatio | null {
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
    if (used.length < GAIN_MIN_BINS) return null;
    const points = used.map((bin) => ({ x: median(bin.b), y: median(bin.a), n: bin.a.length }));
    const w = points.reduce((sum, p) => sum + p.n, 0);
    const mx = points.reduce((sum, p) => sum + p.n * p.x, 0) / w;
    const my = points.reduce((sum, p) => sum + p.n * p.y, 0) / w;
    const sxx = points.reduce((sum, p) => sum + p.n * (p.x - mx) ** 2, 0);
    const sxy = points.reduce((sum, p) => sum + p.n * (p.x - mx) * (p.y - my), 0);
    const sum2 = points.reduce((sum, p) => sum + p.n * p.x ** 2, 0);
    if (!(sxx > GAIN_MIN_LEVER * sum2)) return null; // the bins' medians coincide: no lever arm
    const slope = sxy / sxx;
    return slope > 0 ? { d: Math.log(slope), w } : null;
}
