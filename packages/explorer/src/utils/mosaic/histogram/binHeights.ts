import type { OutputHistogram } from '../../../@types/overlay/histogram/OutputHistogram';
import type { RgbChannel } from '../../../@types/overlay/histogram/RgbChannel';
import { HISTOGRAM_LEVELS, RGB_CHANNELS } from './histogram.constants';

function tallest(histogram: OutputHistogram, first: number, last: number): number {
    return Math.max(
        0,
        ...RGB_CHANNELS.flatMap((channel) => histogram.bins[channel].slice(first, last)),
    );
}

/** Each channel's bar height, 0–1: √(count / the tallest interior bin of all three), end bins capped at 1. */
export function binHeights(histogram: OutputHistogram): Record<RgbChannel, number[]> {
    // The end bins pile up every clipped pixel and would flatten the rest, so they stay out of the peak;
    // only when nothing else is counted do they set it.
    const peak =
        tallest(histogram, 1, HISTOGRAM_LEVELS - 1) || tallest(histogram, 0, HISTOGRAM_LEVELS);
    const heightOf = (count: number) => (peak === 0 ? 0 : Math.min(1, Math.sqrt(count / peak)));
    return {
        red: histogram.bins.red.map(heightOf),
        green: histogram.bins.green.map(heightOf),
        blue: histogram.bins.blue.map(heightOf),
    };
}
