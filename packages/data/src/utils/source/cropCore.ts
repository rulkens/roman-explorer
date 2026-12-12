import type { LevelImage } from '../../@types/levels/LevelImage';

/** Drops `border` pixels from every side. */
export function cropCore(full: LevelImage, border: number): LevelImage {
    const width = full.width - 2 * border;
    const height = full.height - 2 * border;
    const data = new Float32Array(width * height);
    for (let y = 0; y < height; y++) {
        const from = (y + border) * full.width + border;
        data.set(full.data.subarray(from, from + width), y * width);
    }
    return { width, height, data };
}
