import type { ClipSide } from '../../../@types/overlay/histogram/ClipSide';
import type { OutputHistogram } from '../../../@types/overlay/histogram/OutputHistogram';
import type { RgbChannel } from '../../../@types/overlay/histogram/RgbChannel';
import { HISTOGRAM_LEVELS } from './histogram.constants';

/** Per channel, whether any pixel sits at that end: level 0 for shadows, level 255 for highlights (the triangle's tint). */
export function clippedChannels(
    histogram: OutputHistogram,
    side: ClipSide,
): Record<RgbChannel, boolean> {
    const level = side === 'shadows' ? 0 : HISTOGRAM_LEVELS - 1;
    return {
        red: histogram.bins.red[level] > 0,
        green: histogram.bins.green[level] > 0,
        blue: histogram.bins.blue[level] > 0,
    };
}
