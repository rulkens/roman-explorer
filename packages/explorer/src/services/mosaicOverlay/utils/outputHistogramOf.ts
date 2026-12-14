import type { OutputHistogram } from '../../../@types/overlay/histogram/OutputHistogram';
import { HISTOGRAM_LEVELS } from '../../../utils/mosaic/histogram/histogram.constants';
import { HISTOGRAM_CLIP_WORDS } from '../mosaicOverlay.constants';

/** The bins buffer's words (layout: shaders/histogram/compute.wesl) as a histogram; shares are 0 when no pixel was counted. */
export function outputHistogramOf(words: readonly number[]): OutputHistogram {
    const channel = (index: number) =>
        words.slice(index * HISTOGRAM_LEVELS, (index + 1) * HISTOGRAM_LEVELS);
    const red = channel(0);
    // Every counted pixel adds one to each channel, so one channel's sum is the pixel count.
    const total = red.reduce((sum, count) => sum + count, 0);
    const share = (count: number) => (total === 0 ? 0 : count / total);
    return {
        bins: { red, green: channel(1), blue: channel(2) },
        total,
        clip: {
            shadows: share(words[HISTOGRAM_CLIP_WORDS.shadows]),
            highlights: share(words[HISTOGRAM_CLIP_WORDS.highlights]),
        },
    };
}
