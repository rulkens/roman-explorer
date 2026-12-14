import type { LevelImage } from '../../@types/levels/LevelImage';

/**
 * Fills, in place, every 4-connected NaN island of at most `maxPx` pixels that touches no image edge with the
 * mean of its finite rim, and returns how many pixels it filled. Single-filter drizzle dropouts are such
 * islands; left NaN, they show as coloured grain once the filters are composited.
 * Runs after `saturatedPixels` has set cores to +Infinity: an Infinity rim pixel is not averaged, and an island
 * whose rim is all Infinity stays NaN. Edge-joined NaN (no coverage) and larger islands stay no data.
 */
export function fillSmallHoles({ width, height, data }: LevelImage, maxPx: number): number {
    const seen = new Uint8Array(width * height);
    const stack: number[] = [];
    const island: number[] = [];
    const neighbours = (p: number) => {
        const x = p % width;
        const out: number[] = [];
        if (x > 0) out.push(p - 1);
        if (x < width - 1) out.push(p + 1);
        if (p >= width) out.push(p - width);
        if (p < (height - 1) * width) out.push(p + width);
        return out;
    };
    let filled = 0;
    for (let start = 0; start < data.length; start++) {
        if (seen[start] || data[start] === data[start]) continue;
        island.length = 0;
        let size = 0;
        let onEdge = false;
        seen[start] = 1;
        stack.push(start);
        // The whole island is flooded so its pixels are marked seen; only the first maxPx + 1 are kept.
        for (let p = stack.pop(); p !== undefined; p = stack.pop()) {
            if (++size <= maxPx) island.push(p);
            const around = neighbours(p);
            if (around.length < 4) onEdge = true;
            for (const q of around)
                if (data[q] !== data[q] && !seen[q]) {
                    seen[q] = 1;
                    stack.push(q);
                }
        }
        if (onEdge || size > maxPx) continue;
        const rim = new Set(island.flatMap(neighbours).filter((q) => data[q] - data[q] === 0));
        if (rim.size === 0) continue;
        let sum = 0;
        for (const q of rim) sum += data[q];
        for (const p of island) data[p] = sum / rim.size;
        filled += size;
    }
    return filled;
}
