import { expect, test } from 'vitest';
import { rampStep } from '../../tools/seamCheck/page/stats/rampStep';

/** Strips 8 rows deep on each side, 30 px per row, noise cycling -1 0 1: mean 0, rms sqrt(2/3) = 0.8165
 * (sigma); its MAD is 1, so the clip sits at 3 x 1.4826 = 4.45. */
function strips(valueAt: (d: number) => number): { d: number[]; values: number[] } {
    const d: number[] = [];
    const values: number[] = [];
    for (const depth of [-8, -7, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7, 8])
        for (let i = 0; i < 30; i++) {
            d.push(depth);
            values.push(valueAt(depth) + ((i % 3) - 1));
        }
    return { d, values };
}

test('a gradient across the line, 2 units per px (2.4 sigma), is no step', () => {
    const { d, values } = strips((depth) => 100 + 2 * depth);
    const step = rampStep(d, values);
    expect(step.sigma).toBeCloseTo(0.8165, 4);
    expect(step.ratio).toBeCloseTo(0, 6);
});

test('the same gradient plus a 2 sigma step on side A reads 2 sigma', () => {
    const { d, values } = strips(
        (depth) => 100 + 2 * depth + (depth > 0 ? 2 * Math.sqrt(2 / 3) : 0),
    );
    expect(rampStep(d, values).ratio).toBeCloseTo(2, 6);
});

test('stars on side A are clipped, not read as a step', () => {
    // Each replaces a 0-noise pixel; unclipped, each row's mean would move by 155 / 30 = 5.2 units (6 sigma).
    const { d, values } = strips(() => 100);
    values[d.indexOf(1) + 1] = 255;
    values[d.indexOf(2) + 1] = 255;
    expect(rampStep(d, values).ratio).toBeCloseTo(0, 6);
});

test('an empty side fails every comparison instead of passing as a zero step', () => {
    const step = rampStep([1, 2], [5, 5]);
    expect(step.step <= step.sigma).toBe(false);
});
