import { expect, test } from 'vitest';
import { featherWeights } from '../../src/utils/stack/featherWeights';

const smoothstep = (t: number) => t * t * (3 - 2 * t);

/** A `width × height` image of 1s with NaN at the pixels `isNaN` picks, and a weight of 1 everywhere. */
function field(width: number, height: number, isNaN: (x: number, y: number) => boolean) {
    const data = new Float32Array(width * height);
    for (let y = 0; y < height; y++)
        for (let x = 0; x < width; x++) data[y * width + x] = isNaN(x, y) ? NaN : 1;
    return { image: { width, height, data }, weight: new Float32Array(width * height).fill(1) };
}

test('featherWeights fades a weight to the gap by smoothstep over the margin and leaves it whole beyond', () => {
    const { image, weight } = field(40, 1, (x) => x < 10);
    featherWeights(image, weight, 8, 6);
    for (let x = 0; x < 10; x++) expect(weight[x]).toBe(0);
    for (let x = 10; x < 18; x++) expect(weight[x]).toBeCloseTo(smoothstep((x - 9) / 8), 6);
    for (let x = 18; x < 40; x++) expect(weight[x]).toBe(1);
});

test("featherWeights zeroes a speck's own pixels and feathers nothing around it", () => {
    const speck = (x: number, y: number) => x >= 4 && x < 6 && y >= 4 && y < 6;
    const { image, weight } = field(10, 10, speck);
    featherWeights(image, weight, 8, 6);
    for (let y = 0; y < 10; y++)
        for (let x = 0; x < 10; x++) expect(weight[y * 10 + x]).toBe(speck(x, y) ? 0 : 1);
});

test('featherWeights feathers around an enclosed gap as around an edge-joined one', () => {
    // A 7-px enclosed island: a row of 7 at y = 10, x = 10..16.
    const { image, weight } = field(30, 30, (x, y) => y === 10 && x >= 10 && x < 17);
    featherWeights(image, weight, 8, 6);
    expect(weight[11 * 30 + 13]).toBeCloseTo(smoothstep(1 / 8), 6);
    expect(weight[10 * 30 + 9]).toBeCloseTo(smoothstep(1 / 8), 6);
    expect(weight[13 * 30 + 13]).toBeCloseTo(smoothstep(3 / 8), 6);
    // Diagonal from the island's end (16, 10): d = √(3² + 4²) = 5.
    expect(weight[14 * 30 + 19]).toBeCloseTo(smoothstep(5 / 8), 6);
    expect(weight[25 * 30 + 13]).toBe(1);
});
