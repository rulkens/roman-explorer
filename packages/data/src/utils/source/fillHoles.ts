import type { LevelImage } from '../../@types/levels/LevelImage';
import { pullPush } from './pullPush';
import { MASK_FILLED } from './source.constants';

/**
 * Fills, in place, every MASK_FILLED pixel by `pullPush` from the valid pixels around it: finite and not
 * MASK_FILLED, so a +Infinity core, an unfilled NaN or another hole's fill is never read. Each 4-connected
 * hole runs in its own square window, its bounding box and a one-pixel ring padded to a power of two with the
 * hole in the middle, so a 1-px hole on a slope lands on the line: a whole-image pyramid for a few hundred small
 * holes would be wasted work.
 */
export function fillHoles({ width, height, data }: LevelImage, mask: Uint8Array): void {
    const done = new Uint8Array(width * height);
    const stack: number[] = [];
    // A loop body whose locals a closure captures allocates a context each pass: 25 M of them, if the hole's
    // work sat in the scan loop itself.
    const fill = (start: number) => {
        const hole: number[] = [];
        let x0 = width;
        let x1 = -1;
        let y0 = height;
        let y1 = -1;
        const visit = (q: number) => {
            if (done[q] || !(mask[q] & MASK_FILLED)) return;
            done[q] = 1;
            stack.push(q);
        };
        visit(start);
        for (let p = stack.pop(); p !== undefined; p = stack.pop()) {
            hole.push(p);
            const x = p % width;
            const y = (p - x) / width;
            x0 = Math.min(x0, x);
            x1 = Math.max(x1, x);
            y0 = Math.min(y0, y);
            y1 = Math.max(y1, y);
            if (x > 0) visit(p - 1);
            if (x < width - 1) visit(p + 1);
            if (y > 0) visit(p - width);
            if (y < height - 1) visit(p + width);
        }
        const side = 2 ** Math.ceil(Math.log2(Math.max(x1 - x0, y1 - y0) + 3));
        // Pull-push is symmetric about its window's centre, so a hole centred in it fills symmetrically. When the
        // padding is odd, the odd pixel goes on either side in turn and the fills are averaged. The edge clamps.
        const placements = (lo: number, hi: number, size: number) => {
            const span = Math.min(side, size);
            const padding = side - (hi - lo + 1);
            const before = lo - (padding >> 1);
            const froms = padding & 1 ? [before, before - 1] : [before];
            return froms.map((from) => ({ from: Math.min(Math.max(from, 0), size - span), span }));
        };
        const sums = new Float64Array(hole.length);
        let runs = 0;
        for (const wy of placements(y0, y1, height))
            for (const wx of placements(x0, x1, width)) {
                const patch = new Float32Array(wx.span * wy.span);
                for (let j = 0; j < wy.span; j++)
                    for (let i = 0; i < wx.span; i++) {
                        const p = (wy.from + j) * width + wx.from + i;
                        patch[j * wx.span + i] = mask[p] & MASK_FILLED ? NaN : data[p];
                    }
                pullPush({ width: wx.span, height: wy.span, data: patch });
                hole.forEach((p, k) => {
                    const x = (p % width) - wx.from;
                    const y = Math.floor(p / width) - wy.from;
                    sums[k] += patch[y * wx.span + x];
                });
                runs++;
            }
        hole.forEach((p, k) => (data[p] = sums[k] / runs));
    };
    for (let start = 0; start < mask.length; start++)
        if (mask[start] & MASK_FILLED && !done[start]) fill(start);
}
