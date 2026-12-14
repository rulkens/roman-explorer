import { expect, test } from 'vitest';
import type { VisitStack } from '../../src/@types/stack/VisitStack';
import { addVisit } from '../../src/utils/stack/addVisit';
import { featherWeights } from '../../src/utils/stack/featherWeights';
import { skyOffsets } from '../../src/utils/stack/skyOffsets';
import { skySamples } from '../../src/utils/stack/skySamples';
import { stackedImage } from '../../src/utils/stack/stackedImage';

const [WIDTH, HEIGHT, MARGIN, SPECK] = [120, 16, 8, 6];

/** A one-input visit over the columns `covers` picks, sampling `value(x)` there, weight 1. */
function visit(covers: (x: number) => boolean, value: (x: number) => number) {
    const data = new Float32Array(WIDTH * HEIGHT).fill(NaN);
    const context = new Uint32Array(WIDTH * HEIGHT);
    for (let p = 0; p < data.length; p++) {
        if (!covers(p % WIDTH)) continue;
        data[p] = value(p % WIDTH);
        context[p] = 1;
    }
    return { data, context, weight: new Float32Array(WIDTH * HEIGHT).fill(1) };
}

/** The whole pipeline a build runs: sample, solve, then feather and add each visit. */
function stackOf(visits: ReturnType<typeof visit>[]) {
    const offsets = skyOffsets(
        visits.map((v) => skySamples(v.data, v.context, 1, 1)),
        1,
    ).visits;
    const stack: VisitStack = {
        width: WIDTH,
        height: HEIGHT,
        sum: new Float32Array(WIDTH * HEIGHT),
        weight: new Float32Array(WIDTH * HEIGHT),
    };
    visits.forEach((v, i) => {
        featherWeights({ width: WIDTH, height: HEIGHT, data: v.data }, v.weight, MARGIN, SPECK);
        addVisit(stack, v.data, v.weight, v.context, 1, offsets[i]);
    });
    return stackedImage(stack).data;
}

const rows = (data: Float32Array) =>
    Array.from({ length: HEIGHT }, (_, y) => [...data.subarray(y * WIDTH, (y + 1) * WIDTH)]);

test('a visit offset by a constant leaves no step across the blend band after the sky match', () => {
    const image = stackOf([
        visit(
            (x) => x < 80,
            () => 5,
        ),
        visit(
            (x) => x >= 40,
            () => 5 + 2.7,
        ),
    ]);
    for (const row of rows(image))
        for (let x = 1; x < WIDTH; x++) expect(Math.abs(row[x] - row[x - 1])).toBeLessThan(1e-5);
});

test('a residual the sky match leaves is blended in by smoothstep over the band', () => {
    // B differs from A by 2.7, and by 1 more from x = 70: the median over the overlap (40–79) sees 2.7, so
    // the offsets are ∓1.35 and A sits at 1.35, B at 1.35 up to x = 69 and at 2.35 from x = 70.
    const image = stackOf([
        visit(
            (x) => x < 80,
            () => 0,
        ),
        visit(
            (x) => x >= 40,
            (x) => 2.7 + (x >= 70 ? 1 : 0),
        ),
    ]);
    const smoothstep = (t: number) => t * t * (3 - 2 * t);
    // A fades out towards its gap at x = 80: weight smoothstep((80 − x) / 8) from x = 73.
    const weightA = (x: number) => (x >= 80 ? 0 : smoothstep(Math.min(1, (80 - x) / MARGIN)));
    for (const row of rows(image))
        for (let x = 70; x < 90; x++)
            expect(row[x]).toBeCloseTo((weightA(x) * 1.35 + 2.35) / (weightA(x) + 1), 5);
});

test("a pixel NaN in every visit stays NaN, and one NaN in one visit takes the other's value", () => {
    const a = visit(
        () => true,
        () => 2,
    );
    const b = visit(
        () => true,
        () => 4,
    );
    const [both, onlyB] = [5 * WIDTH + 10, 5 * WIDTH + 50];
    for (const v of [a, b]) [v.data[both], v.context[both]] = [NaN, 0];
    [a.data[onlyB], a.context[onlyB]] = [NaN, 0];
    const image = stackOf([a, b]);
    expect(image[both]).toBeNaN();
    // Both visits level at 3 after the sky match: b's 4 less its offset of 1.
    expect(image[onlyB]).toBeCloseTo(3, 6);
    expect(image[onlyB + 1]).toBeCloseTo(3, 6);
});

test('a one-visit stack is the visit', () => {
    const v = visit(
        () => true,
        (x) => Math.sin(x),
    );
    // Isolated NaN pixels (specks, so nothing feathers), and powers of two that keep w·x / w exact in f32.
    for (let p = 0; p < v.data.length; p += 37) [v.data[p], v.context[p]] = [NaN, 0];
    v.weight.forEach((_, p) => (v.weight[p] = 2 ** ((p % 4) - 1)));
    const image = stackOf([v]);
    image.forEach((value, p) => {
        if (Number.isNaN(v.data[p])) expect(value).toBeNaN();
        else expect(value).toBe(v.data[p]);
    });
});

test('a combination no sample matched takes the mean of its inputs’ offsets', () => {
    const stack: VisitStack = {
        width: 2,
        height: 1,
        sum: new Float32Array(2),
        weight: new Float32Array(2),
    };
    const offsets = { combos: new Map([['1', 1]]), inputs: [1, 3], mean: 2 };
    // Pixel 0 is input 0 alone (matched: 1), pixel 1 inputs 0 and 1 (never matched: (1 + 3) / 2).
    addVisit(
        stack,
        new Float32Array([5, 5]),
        new Float32Array([1, 1]),
        new Uint32Array([1, 3]),
        1,
        offsets,
    );
    expect([...stackedImage(stack).data]).toEqual([4, 3]);
});

test("a pixel of no input, or of an input the visit never sampled, takes the visit's mean offset", () => {
    const stack: VisitStack = {
        width: 3,
        height: 1,
        sum: new Float32Array(3),
        weight: new Float32Array(3),
    };
    const offsets = { combos: new Map([['1', 1]]), inputs: [1], mean: 2 };
    // Context 0 (no input), 2 (input 1, past `inputs`), 3 (inputs 0 and 1: (1 + 2) / 2).
    const context = new Uint32Array([0, 2, 3]);
    addVisit(stack, new Float32Array([5, 5, 5]), new Float32Array([1, 1, 1]), context, 1, offsets);
    expect([...stackedImage(stack).data]).toEqual([3, 3, 3.5]);
});
