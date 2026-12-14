import { expect, test } from 'vitest';
import { squaredDistances } from '../../src/utils/geometry/squaredDistances';

test('squaredDistances gives each pixel its squared Euclidean distance to the nearest seed', () => {
    // 7 × 5 with seeds at (1, 1) and (6, 4).
    const [width, height] = [7, 5];
    const seed = new Uint8Array(width * height);
    seed[1 * width + 1] = 1;
    seed[4 * width + 6] = 1;
    const d2 = squaredDistances(seed, width, height);
    for (let y = 0; y < height; y++)
        for (let x = 0; x < width; x++) {
            const nearest = Math.min((x - 1) ** 2 + (y - 1) ** 2, (x - 6) ** 2 + (y - 4) ** 2);
            expect(d2[y * width + x]).toBe(nearest);
        }
});
