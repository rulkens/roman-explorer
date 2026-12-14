import type { LevelImage } from '../../@types/levels/LevelImage';
import type { Island } from '../../@types/source/Island';

/**
 * The 4-connected NaN islands of `image` that touch no edge, in scan order of their first pixel, each
 * with its finite rim. A coadd's edge-joined NaN is no coverage, often 90% of its 25 M px: a flood over it
 * strides across rows and misses the cache, so NaN is labelled by row runs instead, joined across rows.
 */
export function enclosedIslands({ width, height, data }: LevelImage): Island[] {
    // Per run: its pixels [start, end), its union-find parent, and whether its set touches an edge.
    let start = new Int32Array(1 << 12);
    let end = new Int32Array(start.length);
    let parent = new Int32Array(start.length);
    let edge = new Int32Array(start.length);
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
                [start, end, parent, edge] = [grow(start), grow(end), grow(parent), grow(edge)];
            }
            const r = runs++;
            start[r] = row + x0;
            end[r] = row + x;
            parent[r] = r;
            edge[r] = y === 0 || y === height - 1 || x0 === 0 || x === width ? 1 : 0;
            // 4-connected: a run above joins when their columns overlap.
            for (let a = above; a < first; a++) {
                const a0 = start[a] - row + width;
                const a1 = end[a] - row + width;
                if (a1 <= x0) continue;
                if (a0 >= x) break;
                const ra = root(a);
                const rr = root(r);
                if (ra === rr) continue;
                parent[rr] = ra;
                edge[ra] |= edge[rr];
            }
        }
        above = first;
    }
    const islands: Island[] = [];
    const islandOf = new Map<number, Island>();
    for (let r = 0; r < runs; r++) {
        const set = root(r);
        if (edge[set]) continue;
        let island = islandOf.get(set);
        if (!island) {
            island = { pixels: [], rim: [] };
            islandOf.set(set, island);
            islands.push(island);
        }
        for (let p = start[r]; p < end[r]; p++) island.pixels.push(p);
    }
    // An enclosed pixel never sits on the image edge, so all four neighbours exist.
    const inRim = new Uint8Array(width * height);
    for (const { pixels, rim } of islands) {
        for (const p of pixels)
            for (const q of [p - 1, p + 1, p - width, p + width])
                if (!inRim[q] && data[q] - data[q] === 0) {
                    inRim[q] = 1;
                    rim.push(q);
                }
        for (const q of rim) inRim[q] = 0;
    }
    return islands;
}
