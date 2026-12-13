import type { ChannelStep } from '../../@types/ChannelStep';
import { channelSteps } from './channelSteps';
import { channelValues } from './channelValues';

/**
 * channelSteps over each of `segments` equal stretches of a line: the strips are listed in order along it, so the
 * k-th slice of `a` faces the k-th of `b`. A step along part of a boundary is a seam too, and one median over the
 * whole line hides it. A stretch with no drawn pixel on a side (off screen) is left out.
 */
export function segmentSteps(
    data: Uint8ClampedArray,
    a: number[],
    b: number[],
    segments: number,
): ChannelStep[][] {
    const slice = (pixels: number[], k: number) =>
        pixels.slice(
            Math.floor((k * pixels.length) / segments),
            Math.floor(((k + 1) * pixels.length) / segments),
        );
    return Array.from({ length: segments }, (_, k) => [
        channelValues(data, slice(a, k)),
        channelValues(data, slice(b, k)),
    ])
        .filter(([va, vb]) => va[0].length > 0 && vb[0].length > 0)
        .map(([va, vb]) => channelSteps(va, vb));
}
