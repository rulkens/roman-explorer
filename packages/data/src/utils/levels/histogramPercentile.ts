import type { Histogram } from '../../@types/levels/Histogram';

/** The value (MJy/sr) below which `percent` (0–100) of the counts lie; linear in asinh inside a bin. */
export function histogramPercentile(h: Histogram, percent: number): number {
    const total = h.counts.reduce((s, c) => s + c, 0);
    if (total === 0) throw new Error('percentile of an empty histogram');
    const target = (percent / 100) * total;
    const binWidth = (h.max - h.min) / h.counts.length;
    let below = 0;
    let last = 0;
    for (let i = 0; i < h.counts.length; i++) {
        const c = h.counts[i];
        if (c === 0) continue;
        last = i;
        if (below + c >= target) return Math.sinh(h.min + (i + (target - below) / c) * binWidth);
        below += c;
    }
    return Math.sinh(h.min + (last + 1) * binWidth);
}
