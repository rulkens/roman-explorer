import { expect, test } from 'vitest';
import { skyFloor } from '../../src/utils/source/skyFloor';
import { seededGaussian } from '../noise/seededGaussian';

const SIGMAS = 7;

test('skyFloor sits SIGMAS σ under a sky near 0, so none of its noise falls below', () => {
    // An Orion F062 coadd's sky is −1.5 MJy/sr, σ 1.1: most of it is negative and none of it is a hole.
    const data = seededGaussian(100_000, 1.1).map((v) => v - 1.5);

    const floor = skyFloor(data, 1, SIGMAS);

    expect(floor).toBeCloseTo(-1.5 - SIGMAS * 1.1, 0);
    expect(data.filter((v) => v < floor)).toHaveLength(0);
});

test('skyFloor puts a cold pixel under a bright sky below it, and reads one pixel per stride', () => {
    // Fornax A's F158 coadd: sky 0.27, σ 0.045, and cold pixels down to −3270 in the core.
    const data = Float32Array.from([
        ...seededGaussian(100_000, 0.045).map((v) => v + 0.27),
        -4,
        -3270,
        NaN,
    ]);

    const floor = skyFloor(data, 3, SIGMAS);

    expect(floor).toBeCloseTo(0.27 - SIGMAS * 0.045, 1);
    expect(Array.from(data.filter((v) => v < floor))).toEqual([-4, -3270]);
});

test('skyFloor is NaN for an image with no finite pixel, so nothing compares below it', () => {
    expect(skyFloor(new Float32Array([NaN, NaN, Infinity]), 1, SIGMAS)).toBeNaN();
});
