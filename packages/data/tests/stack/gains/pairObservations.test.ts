import { expect, test } from 'vitest';
import { pairObservations } from '../../../src/utils/stack/gains/pairObservations';
import type { SkySamples } from '../../../src/@types/stack/SkySamples';
import { seededGaussian } from '../../noise/seededGaussian';

const N = 3000;
// Five brightness levels (MJy/sr), each pixel at one: a noiseless side's bins then have MAD 0.
const levels = [1.5, 3, 6, 12, 24];
const sky = (scale: number, inputs: number[][], noise = 0): SkySamples => {
    const jitter = seededGaussian(N, noise);
    return {
        pixels: Uint32Array.from({ length: N }, (_, i) => i),
        values: Float32Array.from(
            { length: N },
            (_, i) => scale * levels[i % levels.length] + 0.3 + jitter[i],
        ),
        combos: new Uint16Array(N),
        keys: inputs.map((_, i) => String(i)),
        inputs,
    };
};
const m = (det: string) => `r0108301003001001001_0001_${det}_f062_cal.asdf`;

test('pairObservations writes a single-input pair a < b, whichever visit comes first', () => {
    // WFI16 is noisy and scaled 0.941, WFI18 clean: as a, WFI16 gives y < x and ey > ex = 0.
    const wfi16 = sky(0.941, [[0]], 0.05);
    const wfi18 = sky(1, [[0]]);
    const [forward] = pairObservations(wfi16, [m('wfi16')], wfi18, [m('wfi18')]);
    const [backward] = pairObservations(wfi18, [m('wfi18')], wfi16, [m('wfi16')]);
    expect(forward).toMatchObject({ a: '1083/F062/WFI16', b: '1083/F062/WFI18' });
    expect(forward.bins).toHaveLength(levels.length);
    expect(forward.bins.every((bin) => bin.y < bin.x && bin.ey > bin.ex)).toBe(true);
    expect(backward).toEqual(forward);
});

test('pairObservations skips the same detector and multi-input combinations', () => {
    const a = sky(0.941, [[0]]);
    const b = sky(1, [[0]]);
    expect(pairObservations(a, [m('wfi16')], b, [m('wfi16')])).toEqual([]);
    const both = sky(1, [[0, 1]]);
    expect(pairObservations(a, [m('wfi16')], both, [m('wfi18'), m('wfi17')])).toEqual([]);
});
