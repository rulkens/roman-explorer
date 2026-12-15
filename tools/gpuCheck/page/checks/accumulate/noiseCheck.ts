/**
 * Runs in the page (imported through Vite by gpuCheck.ts): the accumulate shader's σ path on a chunk draw, through
 * the composite. The fade scales n by smoothstep(0, k, (v − sky) / σ) with the filter's pooled σ at the drawn level;
 * noise softening stretches with noiseSigmas · σ / spread (no gain) from its pooled level-0 σ and writes that softness
 * to the r16float target the resolve reads.
 */
import { initGpu } from '../../../../../packages/explorer/src/services/gpu/initGpu';
import type { MosaicDisplay } from '../../../../../packages/explorer/src/@types/mosaic/display/MosaicDisplay';
import type { GpuCheckResult } from '../../../@types/GpuCheckResult';
import {
    CHECK_OUTPUT_FORMAT,
    FADE_DISPLAY,
    FADE_EXPECTED,
    FADE_VALUE,
    HALF_FLOAT_TOLERANCE,
    NOISE_DRAW,
    SOFTEN_DISPLAY,
    SOFTEN_EXPECTED,
    SOFTEN_EXPECTED_SOFTNESS,
    SOFTEN_EXPOSURE_DISPLAY,
    SOFTEN_VALUE,
} from '../../../gpuCheck.constants';
import { checkPipelines } from '../../harness/checkPipelines';
import { groupOnce } from '../../harness/groupOnce';

/** Fade and noise softness against their hand values at CHECK_TEXEL; a WGSL or validation error fails both. */
export async function noiseCheck(): Promise<GpuCheckResult[]> {
    const { device } = await initGpu(document.createElement('canvas'));
    device.pushErrorScope('validation');
    const pipelines = checkPipelines(device, CHECK_OUTPUT_FORMAT);
    const run = (value: number, display: MosaicDisplay) =>
        groupOnce(device, pipelines, display, [
            [{ values: [value, value, value, value], draw: NOISE_DRAW }],
        ]);
    const faded = await run(FADE_VALUE, FADE_DISPLAY);
    const softened = await run(SOFTEN_VALUE, SOFTEN_DISPLAY);
    const exposed = await run(SOFTEN_VALUE, SOFTEN_EXPOSURE_DISPLAY);
    const error = await device.popErrorScope();
    if (error)
        return ['noise-fade', 'noise-soften', 'noise-soften-exposure'].map((name) => ({
            name,
            pass: false,
            detail: error.message,
        }));

    const rgbOff = (rgba: number[], expected: number) =>
        Math.max(...rgba.slice(0, 3).map((c) => Math.abs(c - expected)));
    const soften = (name: string, { rgba, softness }: typeof softened) => ({
        name,
        pass:
            rgbOff(rgba, SOFTEN_EXPECTED) <= HALF_FLOAT_TOLERANCE &&
            Math.abs(softness - SOFTEN_EXPECTED_SOFTNESS) <= HALF_FLOAT_TOLERANCE,
        detail: `rgb (${rgba.slice(0, 3).join(', ')}), expected ${SOFTEN_EXPECTED}; softness ${softness}, expected ${SOFTEN_EXPECTED_SOFTNESS} ±${HALF_FLOAT_TOLERANCE}`,
    });
    return [
        {
            name: 'noise-fade',
            pass:
                rgbOff(faded.rgba, FADE_EXPECTED) <= HALF_FLOAT_TOLERANCE &&
                Math.abs(faded.rgba[3] - 1) <= HALF_FLOAT_TOLERANCE,
            detail: `rgba (${faded.rgba.join(', ')}), expected ${FADE_EXPECTED} in rgb and 1 in alpha`,
        },
        soften('noise-soften', softened),
        soften('noise-soften-exposure', exposed),
    ];
}
