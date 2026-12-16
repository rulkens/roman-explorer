import type { OutputHistogram } from '../../../src/@types/overlay/histogram/OutputHistogram';
import type { RgbChannel } from '../../../src/@types/overlay/histogram/RgbChannel';

/** A histogram with the given counts at the given levels, the rest zero; shares are not under test here. */
export function histogramOf(
    counts: Partial<Record<RgbChannel, Record<number, number>>>,
): OutputHistogram {
    const bins = (channel: RgbChannel) => {
        const list = new Array<number>(256).fill(0);
        for (const [level, count] of Object.entries(counts[channel] ?? {}))
            list[Number(level)] = count;
        return list;
    };
    return {
        bins: { red: bins('red'), green: bins('green'), blue: bins('blue') },
        total: 0,
        clip: { shadows: 0, highlights: 0 },
    };
}
