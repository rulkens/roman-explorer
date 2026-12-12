import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

/** Sorted, merged inclusive ranges of order-`hpOrder` cells, from NESTED pixels at a coarser `order`. */
export function pixelsToRanges(pixels: number[], order: number, hpOrder: number): Vec2[] {
    const span = 4 ** (hpOrder - order);
    const ranges: Vec2[] = [];
    for (const p of [...pixels].sort((a, b) => a - b)) {
        const last = ranges[ranges.length - 1];
        if (last && last[1] + 1 === p * span) last[1] = (p + 1) * span - 1;
        else ranges.push([p * span, (p + 1) * span - 1]);
    }
    return ranges;
}
