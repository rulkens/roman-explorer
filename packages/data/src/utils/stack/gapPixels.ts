import type { LevelImage } from '../../@types/levels/LevelImage';

/**
 * 1 at each NaN pixel of `image` whose 4-connected NaN component has more than `speckMaxPx` pixels, edge-joined
 * or not; 0 elsewhere. Labelled by row runs joined across rows, as `enclosedIslands` does: a pixel flood over a
 * coadd's edge-joined NaN strides across rows and misses the cache.
 */
export function gapPixels({ width, height, data }: LevelImage, speckMaxPx: number): Uint8Array {
    let start = new Int32Array(1 << 12);
    let end = new Int32Array(start.length);
    let parent = new Int32Array(start.length);
    let runs = 0;
    const root = (r: number) => {
        while (parent[r] !== r) r = parent[r] = parent[parent[r]];
        return r;
    };
    let above = 0;
    for (let y = 0; y < height; y++) {
        const row = y * width;
        const first = runs;
        for (let x = 0; x < width; x++) {
            if (data[row + x] === data[row + x]) continue;
            const x0 = x;
            while (x < width && data[row + x] !== data[row + x]) x++;
            if (runs === start.length) {
                const grow = (a: Int32Array) => {
                    const grown = new Int32Array(a.length * 2);
                    grown.set(a);
                    return grown;
                };
                [start, end, parent] = [grow(start), grow(end), grow(parent)];
            }
            const r = runs++;
            [start[r], end[r], parent[r]] = [row + x0, row + x, r];
            // 4-connected: a run above joins when their columns overlap.
            for (let a = above; a < first; a++) {
                if (end[a] - row + width <= x0) continue;
                if (start[a] - row + width >= x) break;
                const [ra, rr] = [root(a), root(r)];
                if (ra !== rr) parent[rr] = ra;
            }
        }
        above = first;
    }
    const size = new Float64Array(runs);
    for (let r = 0; r < runs; r++) size[root(r)] += end[r] - start[r];
    const gap = new Uint8Array(width * height);
    for (let r = 0; r < runs; r++) if (size[root(r)] > speckMaxPx) gap.fill(1, start[r], end[r]);
    return gap;
}
