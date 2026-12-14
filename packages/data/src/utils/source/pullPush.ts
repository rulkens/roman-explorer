import type { LevelImage } from '../../@types/levels/LevelImage';

/**
 * Fills every non-finite pixel of `image` in place from its finite ones by pull-push (Kraus 2009). Pull halves
 * the image into the 2×2 means of finite pixels (a block with none stays empty) down to 1×1; push then fills
 * each empty pixel of a level bilinearly from the level above, so an empty pixel takes 9/16 of its own block,
 * 3/16 of each side block and 1/16 of the diagonal one. Exact on a constant, close on a ramp: a partial block's
 * mean sits off its centre. An image with no finite pixel is left as it is.
 */
export function pullPush(image: LevelImage): void {
    const levels = [image];
    for (let fine = image; fine.width > 1 || fine.height > 1;) {
        const width = Math.ceil(fine.width / 2);
        const height = Math.ceil(fine.height / 2);
        const data = new Float32Array(width * height);
        for (let y = 0; y < height; y++)
            for (let x = 0; x < width; x++) {
                let sum = 0;
                let count = 0;
                for (let j = 2 * y; j < Math.min(2 * y + 2, fine.height); j++)
                    for (let i = 2 * x; i < Math.min(2 * x + 2, fine.width); i++) {
                        const v = fine.data[j * fine.width + i];
                        if (v - v === 0) {
                            sum += v;
                            count++;
                        }
                    }
                data[y * width + x] = count ? sum / count : NaN;
            }
        fine = { width, height, data };
        levels.push(fine);
    }
    if (!(levels.at(-1)!.data[0] - levels.at(-1)!.data[0] === 0)) return;
    for (let k = levels.length - 2; k >= 0; k--) {
        const fine = levels[k];
        const coarse = levels[k + 1];
        // A fine pixel's centre in coarse pixels is half its own, less a quarter; clamped at the border.
        const axis = (i: number, size: number) => {
            const at = Math.min(Math.max(i / 2 - 0.25, 0), size - 1);
            const lo = Math.floor(at);
            return { lo, hi: Math.min(lo + 1, size - 1), t: at - lo };
        };
        for (let y = 0; y < fine.height; y++)
            for (let x = 0; x < fine.width; x++) {
                const p = y * fine.width + x;
                if (fine.data[p] - fine.data[p] === 0) continue;
                const u = axis(x, coarse.width);
                const v = axis(y, coarse.height);
                const at = (cx: number, cy: number) => coarse.data[cy * coarse.width + cx];
                const top = at(u.lo, v.lo) * (1 - u.t) + at(u.hi, v.lo) * u.t;
                const bottom = at(u.lo, v.hi) * (1 - u.t) + at(u.hi, v.hi) * u.t;
                fine.data[p] = top * (1 - v.t) + bottom * v.t;
            }
    }
}
