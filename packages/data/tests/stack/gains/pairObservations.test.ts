import { expect, test } from 'vitest';
import { pairObservations } from '../../../src/utils/stack/gains/pairObservations';
import type { SkySamples } from '../../../src/@types/stack/SkySamples';

const N = 3000;
const sky = (scale: number, inputs: number[][], combo: (i: number) => number): SkySamples => ({
    pixels: Uint32Array.from({ length: N }, (_, i) => i),
    values: Float32Array.from({ length: N }, (_, i) => scale * (1 + (i / N) * 400) + 0.3),
    combos: Uint16Array.from({ length: N }, (_, i) => combo(i)),
    keys: inputs.map((_, i) => String(i)),
    inputs,
});
const m = (det: string) => `r0108301003001001001_0001_${det}_f062_cal.asdf`;

test('pairObservations keeps single-input pairs of different detectors', () => {
    const a = sky(0.941, [[0]], () => 0);
    const b = sky(1, [[0]], () => 0);
    const [edge] = pairObservations(a, [m('wfi16')], b, [m('wfi18')]);
    expect(edge).toMatchObject({ a: '1083/F062/WFI16', b: '1083/F062/WFI18' });
    expect(edge.d).toBeCloseTo(Math.log(0.941), 3);
});

test('pairObservations skips the same detector and multi-input combinations', () => {
    const a = sky(0.941, [[0]], () => 0);
    const b = sky(1, [[0]], () => 0);
    expect(pairObservations(a, [m('wfi16')], b, [m('wfi16')])).toEqual([]);
    const both = sky(1, [[0, 1]], () => 0);
    expect(pairObservations(a, [m('wfi16')], both, [m('wfi18'), m('wfi17')])).toEqual([]);
});
