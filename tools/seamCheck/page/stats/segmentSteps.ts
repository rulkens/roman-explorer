import type { ChannelStep } from '../../@types/ChannelStep';
import type { StripPixel } from '../../@types/StripPixel';
import { channelValues } from './channelValues';
import { rampStep } from './rampStep';

/**
 * rampStep per channel over each of `segments` equal stretches of a line: the strips are listed in order along
 * it, so the k-th slice of `a` faces the k-th of `b`. A step along part of a boundary is a seam too, and one fit
 * over the whole line hides it. A stretch with no drawn pixel on a side (off screen) is left out.
 */
export function segmentSteps(
    data: Uint8ClampedArray,
    a: StripPixel[],
    b: StripPixel[],
    segments: number,
): ChannelStep[][] {
    const drawn = (strip: StripPixel[], k: number) =>
        strip
            .slice(
                Math.floor((k * strip.length) / segments),
                Math.floor(((k + 1) * strip.length) / segments),
            )
            .filter((s) => data[4 * s.pixel + 3] > 0);
    return Array.from({ length: segments }, (_, k) => [drawn(a, k), drawn(b, k)])
        .filter(([sa, sb]) => sa.length > 0 && sb.length > 0)
        .map(([sa, sb]) => {
            const strip = [...sa, ...sb];
            const d = strip.map((s) => s.d);
            const values = channelValues(
                data,
                strip.map((s) => s.pixel),
            );
            return values.map((v) => rampStep(d, v));
        });
}
