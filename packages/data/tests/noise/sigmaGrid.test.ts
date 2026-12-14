import { expect, test } from 'vitest';
import { binLevel } from '../../src/utils/levels/binLevel';
import { sigmaGrid } from '../../src/utils/noise/sigmaGrid';
import { seededGaussian } from './seededGaussian';

const mean = (grid: (number | null)[]) =>
    grid.reduce<number>((sum, v) => sum + v!, 0) / grid.length;

test('sigmaGrid lays cells row-major from array row 0 and nulls empty cells', () => {
    const data = new Float32Array(60 * 60);
    for (let y = 0; y < 60; y++) {
        for (let x = 0; x < 60; x++) {
            const [r, c] = [Math.floor(y / 10), Math.floor(x / 10)];
            const s = 0.01 * (r * 6 + c + 1);
            data[y * 60 + x] = r === 5 && c === 5 ? NaN : (x + y) % 2 ? s : -s;
        }
    }
    const grid = sigmaGrid({ width: 60, height: 60, data }, 6, 40_000, 100);
    expect(grid).toHaveLength(36);
    for (let i = 0; i < 35; i++)
        expect(grid[i]).toBeCloseTo(1.4826 * Math.fround(0.01 * (i + 1)), 6);
    expect(grid[35]).toBeNull();
});

test('sigmaGrid strides over the finite pixels, so a half-NaN cell keeps its full sample', () => {
    // 100 px per cell, rows 0–4 NaN: 50 finite. Striding over all 100 would keep only 25 < 40.
    const data = Float32Array.from({ length: 60 * 60 }, (_, i) =>
        Math.floor(i / 60) % 10 < 5 ? NaN : i % 2 ? 1 : -1,
    );
    expect(sigmaGrid({ width: 60, height: 60, data }, 6, 50, 40)[0]).toBeCloseTo(1.4826, 6);
});

test('σ halves per 2×2 bin on independent noise', () => {
    const image = {
        width: 240,
        height: 240,
        data: seededGaussian(240 * 240, 1),
        mask: new Uint8Array(240 * 240),
    };
    const ratio =
        mean(sigmaGrid(binLevel(image), 6, 40_000, 100)) / mean(sigmaGrid(image, 6, 40_000, 100));
    expect(ratio).toBeGreaterThan(0.47);
    expect(ratio).toBeLessThan(0.53);
});
