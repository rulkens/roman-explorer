import { describe, expect, it } from 'vitest';
import { bandTiles } from '../../../src/utils/mosaic/export/bandTiles';

describe('bandTiles', () => {
    it('the tiles of every band cover a 5000 × 3000 frame exactly once', () => {
        const [width, height, tilePx] = [5000, 3000, 2048];
        const counts = new Uint8Array(width * height);
        for (let y = 0; y < height; y += tilePx)
            for (const { origin, size } of bandTiles([width, height], y, tilePx))
                for (let row = origin[1]; row < origin[1] + size[1]; row++)
                    for (let col = origin[0]; col < origin[0] + size[0]; col++)
                        counts[row * width + col]++;
        expect(counts.every((count) => count === 1)).toBe(true);
    });
});
