import type { LevelImage } from '../../@types/levels/LevelImage';
import { SATURATED_RIM_MIN } from './source.constants';

/**
 * Indices (ascending) of the NaN pixels that are saturated, not missing. A coadd writes NaN for no coverage (the
 * NaN joined to the image edge), for saturated star cores, and for masked pixels; a core sits in bright wings,
 * so an enclosed island counts when the median of its finite rim reaches SATURATED_RIM_MIN.
 * The explorer's twin over preview PNGs is `noDataMask`.
 */
export function saturatedPixels({ width, height, data }: LevelImage): number[] {
    const seen = new Uint8Array(width * height);
    const stack: number[] = [];
    // 4-connected flood over unseen NaN from `start`; `island` and `rim` collect what it reaches when given.
    const flood = (start: number, island?: number[], rim?: Set<number>) => {
        const visit = (p: number) => {
            if (data[p] === data[p]) rim?.add(p);
            else if (!seen[p]) {
                seen[p] = 1;
                stack.push(p);
            }
        };
        visit(start);
        for (let p = stack.pop(); p !== undefined; p = stack.pop()) {
            island?.push(p);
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
    const saturated: number[] = [];
    for (let p = 0; p < width * height; p++) {
        if (seen[p] || data[p] === data[p]) continue;
        const island: number[] = [];
        const rim = new Set<number>();
        flood(p, island, rim);
        const values = [...rim].map((q) => data[q]).filter((v) => v - v === 0);
        const median = values.sort((a, b) => a - b)[values.length >> 1]; // undefined: no finite rim
        if (median >= SATURATED_RIM_MIN) for (const q of island) saturated.push(q);
    }
    return saturated.sort((a, b) => a - b);
}
