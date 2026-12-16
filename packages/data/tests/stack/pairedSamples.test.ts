import { expect, test } from 'vitest';
import type { SkySamples } from '../../src/@types/stack/SkySamples';
import { pairedSamples } from '../../src/utils/stack/pairedSamples';

const samples = (pixels: number[], values: number[], combos: number[]): SkySamples => ({
    pixels: Uint32Array.from(pixels),
    values: Float32Array.from(values),
    combos: Uint16Array.from(combos),
    keys: ['0', '1'],
    inputs: [[0], [1]],
});

test('pairedSamples pairs only the pixels both visits sampled, by combination pair', () => {
    const a = samples([0, 2, 4], [10, 20, 30], [0, 0, 1]);
    const b = samples([2, 3, 4], [1, 2, 3], [1, 1, 0]);
    const pairs = pairedSamples(a, b);
    expect([...pairs.keys()].sort()).toEqual([1, 65536]);
    expect(pairs.get(1)).toEqual({ a: [20], b: [1] });
    expect(pairs.get(65536)).toEqual({ a: [30], b: [3] });
});
