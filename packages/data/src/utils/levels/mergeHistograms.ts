import type { Histogram } from '../../@types/levels/Histogram';

/** Adds counts; integer sums keep the merge exact, so a pooled percentile equals one over all the pixels. */
export function mergeHistograms(a: Histogram, b: Histogram): Histogram {
    if (a.min !== b.min || a.max !== b.max || a.counts.length !== b.counts.length) {
        throw new Error('cannot merge histograms with different bins');
    }
    return { min: a.min, max: a.max, counts: a.counts.map((c, i) => c + b.counts[i]) };
}
