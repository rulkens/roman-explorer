import type { SkyEstimate } from '../../@types/noise/SkyEstimate';
import { MAD_TO_SIGMA, SIGMA_CLIP, SIGMA_CLIP_ITERATIONS } from './noise.constants';
import { sortFloats } from './sortFloats';

/** Median of the sorted window `[lo, hi)`; an even count takes the mean of the middle two. */
function median(sorted: Float32Array, lo: number, hi: number): number {
    const mid = lo + ((hi - lo) >> 1);
    return (hi - lo) % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/** First index in `[lo, hi)` whose value passes `before` no longer (the window is sorted). */
function firstNotBefore(
    sorted: Float32Array,
    lo: number,
    hi: number,
    before: (v: number) => boolean,
) {
    while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (before(sorted[mid])) lo = mid + 1;
        else hi = mid;
    }
    return lo;
}

/**
 * Median of |v − m| over a sorted window: the deviations left of m and right of m are each
 * sorted, so merging them from m outward reaches the middle rank in n / 2 steps, no second sort.
 */
function mad(sorted: Float32Array, lo: number, hi: number, m: number): number {
    let left = firstNotBefore(sorted, lo, hi, (v) => v < m) - 1;
    let right = left + 1;
    const next = () =>
        right >= hi || (left >= lo && m - sorted[left] <= sorted[right] - m)
            ? m - sorted[left--]
            : sorted[right++] - m;
    const n = hi - lo;
    for (let rank = 0; rank < (n - 1) >> 1; rank++) next();
    const deviation = next();
    return n % 2 ? deviation : (deviation + next()) / 2;
}

/**
 * Sky level and σ of `values` under sources: σ = MAD_TO_SIGMA · MAD, `sky` the median of the last
 * window (the sky grid needs both from one clip), clipping |v − median| > SIGMA_CLIP · σ
 * until nothing more drops or SIGMA_CLIP_ITERATIONS pass. Sorting once makes each clip a
 * narrower window. Non-finite values are ignored; null when fewer than `minCount` remain or σ is 0.
 */
export function robustSky(values: Float32Array, minCount: number): SkyEstimate | null {
    // NaN sorts last and ±Infinity to the ends, so the finite values are one window.
    const sorted = sortFloats(values);
    let lo = firstNotBefore(sorted, 0, sorted.length, (v) => v === -Infinity);
    let hi = firstNotBefore(sorted, lo, sorted.length, (v) => v < Infinity);
    for (let pass = 0; hi - lo >= minCount; pass++) {
        const m = median(sorted, lo, hi);
        const sigma = MAD_TO_SIGMA * mad(sorted, lo, hi, m);
        // A σ of 0 (a constant cell) would divide by zero downstream: null means no usable σ.
        if (!(sigma > 0)) return null;
        if (pass === SIGMA_CLIP_ITERATIONS) return { sky: m, sigma };
        const keepLo = firstNotBefore(sorted, lo, hi, (v) => v < m - SIGMA_CLIP * sigma);
        const keepHi = firstNotBefore(sorted, keepLo, hi, (v) => v <= m + SIGMA_CLIP * sigma);
        if (keepLo === lo && keepHi === hi) return { sky: m, sigma };
        [lo, hi] = [keepLo, keepHi];
    }
    return null;
}
