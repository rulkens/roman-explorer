import type { Histogram } from '../../@types/levels/Histogram';
import type { LevelImage } from '../../@types/levels/LevelImage';
import { HISTOGRAM_ASINH_MAX, HISTOGRAM_ASINH_MIN, HISTOGRAM_BINS } from './levels.constants';

/** Counts of the finite pixels in equal bins of asinh(v); values outside the range land in the edge bins. */
export function levelHistogram(image: LevelImage): Histogram {
    const counts = new Array<number>(HISTOGRAM_BINS).fill(0);
    const scale = HISTOGRAM_BINS / (HISTOGRAM_ASINH_MAX - HISTOGRAM_ASINH_MIN);
    for (const v of image.data) {
        if (!Number.isFinite(v)) continue;
        const bin = Math.floor((Math.asinh(v) - HISTOGRAM_ASINH_MIN) * scale);
        counts[Math.min(HISTOGRAM_BINS - 1, Math.max(0, bin))]++;
    }
    return { min: HISTOGRAM_ASINH_MIN, max: HISTOGRAM_ASINH_MAX, counts };
}
