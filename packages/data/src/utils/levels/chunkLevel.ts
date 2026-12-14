import type { LevelChunk } from '../../@types/levels/LevelChunk';
import type { MaskedImage } from '../../@types/source/MaskedImage';

/**
 * Tiles `image` into chunks of up to `chunkPx` core pixels, row by row, each ringed by `gutter` neighbour
 * pixels; each chunk's mask is cut the same way.
 */
export function chunkLevel(
    image: MaskedImage,
    fileSetName: string,
    level: number,
    chunkPx: number,
    gutter: number,
): LevelChunk[] {
    const chunks: LevelChunk[] = [];
    for (let cy = 0; cy * chunkPx < image.height; cy++) {
        for (let cx = 0; cx * chunkPx < image.width; cx++) {
            const x0 = cx * chunkPx;
            const y0 = cy * chunkPx;
            const width = Math.min(chunkPx, image.width - x0) + 2 * gutter;
            const height = Math.min(chunkPx, image.height - y0) + 2 * gutter;
            const data = new Float32Array(width * height).fill(NaN);
            const mask = new Uint8Array(width * height);
            for (let j = 0; j < height; j++) {
                const sy = y0 - gutter + j;
                if (sy < 0 || sy >= image.height) continue;
                const sx0 = Math.max(0, x0 - gutter);
                const sx1 = Math.min(image.width, x0 - gutter + width);
                const from = sy * image.width;
                const to = j * width + (sx0 - (x0 - gutter));
                data.set(image.data.subarray(from + sx0, from + sx1), to);
                mask.set(image.mask.subarray(from + sx0, from + sx1), to);
            }
            chunks.push({ key: { fileSetName, level, cx, cy }, width, height, gutter, data, mask });
        }
    }
    return chunks;
}
