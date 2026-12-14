import type { LevelImage } from '../../@types/levels/LevelImage';
import type { Island } from '../../@types/source/Island';

/**
 * The 4-connected NaN islands of `image` that touch no edge, in scan order of their first pixel, each
 * with its finite rim. A coadd's edge-joined NaN is no coverage, often a million pixels: it is flooded
 * first, from the border, and never collected.
 */
export function enclosedIslands({ width, height, data }: LevelImage): Island[] {
    // 1: flooded NaN; 2: already in the current island's rim (cleared when the island is done).
    const seen = new Uint8Array(width * height);
    const stack: number[] = [];
    const flood = (start: number, island?: Island) => {
        const visit = (p: number) => {
            if (data[p] !== data[p]) {
                if (!seen[p]) {
                    seen[p] = 1;
                    stack.push(p);
                }
            } else if (island && seen[p] === 0 && data[p] - data[p] === 0) {
                seen[p] = 2;
                island.rim.push(p);
            }
        };
        visit(start);
        for (let p = stack.pop(); p !== undefined; p = stack.pop()) {
            island?.pixels.push(p);
            const x = p % width;
            if (x > 0) visit(p - 1);
            if (x < width - 1) visit(p + 1);
            if (p >= width) visit(p - width);
            if (p < (height - 1) * width) visit(p + width);
        }
    };
    for (let x = 0; x < width; x++) {
        flood(x);
        flood((height - 1) * width + x);
    }
    for (let y = 0; y < height; y++) {
        flood(y * width);
        flood(y * width + width - 1);
    }
    const islands: Island[] = [];
    for (let p = 0; p < width * height; p++) {
        if (seen[p] || data[p] === data[p]) continue;
        const island: Island = { pixels: [], rim: [] };
        flood(p, island);
        for (const q of island.rim) seen[q] = 0;
        islands.push(island);
    }
    return islands;
}
