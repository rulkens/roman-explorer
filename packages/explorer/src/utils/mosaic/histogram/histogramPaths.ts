import type { RgbChannel } from '../../../@types/overlay/histogram/RgbChannel';

function areaPath(heights: number[], height: number): string {
    const top = (bar: number) => (height * (1 - bar)).toFixed(2);
    const steps = heights.map((bar, level) => `L${level} ${top(bar)}L${level + 1} ${top(bar)}`);
    return `M0 ${height}${steps.join('')}L${heights.length} ${height}Z`;
}

/** Each channel's closed area path through its bar heights, one viewBox unit per level, `height` units tall, baseline at the bottom. */
export function histogramPaths(
    heights: Record<RgbChannel, number[]>,
    height: number,
): Record<RgbChannel, string> {
    return {
        red: areaPath(heights.red, height),
        green: areaPath(heights.green, height),
        blue: areaPath(heights.blue, height),
    };
}
