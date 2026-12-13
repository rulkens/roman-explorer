/**
 * Runs in the page (imported through Vite by gpuCheck.ts): the accumulate shader's σ path on a chunk draw. The fade
 * scales n by smoothstep(0, k, (v − sky) / σ) with the filter's pooled σ at the drawn level; noise softening
 * stretches with noiseSigmas · σ / spread · gain from its pooled level-0 σ and writes that softness to the r16float
 * target the resolve reads.
 */
import { initGpu } from '../../../packages/explorer/src/services/gpu/initGpu';
import { accumulatePipeline } from '../../../packages/explorer/src/services/mosaicOverlay/gpu/pipelines';
import type { MosaicDisplay } from '../../../packages/explorer/src/@types/mosaic/MosaicDisplay';
import type { GpuCheckResult } from '../@types/GpuCheckResult';
import { accumulateOnce } from './accumulateOnce';
import {
    CHECK_TEXEL,
    CHECK_TOLERANCE,
    FADE_DISPLAY,
    FADE_EXPECTED,
    FADE_VALUE,
    NOISE_DRAW,
    READBACK_ROW_BYTES,
    SOFTEN_DISPLAY,
    SOFTEN_EXPECTED,
    SOFTEN_EXPECTED_SOFTNESS,
    SOFTEN_VALUE,
    SOFTNESS_TOLERANCE,
} from '../gpuCheck.constants';

/** IEEE half-float bits to a number (normals and subnormals; the checks write neither Infinity nor NaN). */
function halfToFloat(bits: number): number {
    const exponent = (bits >> 10) & 0x1f;
    const magnitude = exponent
        ? 2 ** (exponent - 15) * (1 + (bits & 0x3ff) / 1024)
        : 2 ** -14 * ((bits & 0x3ff) / 1024);
    return bits & 0x8000 ? -magnitude : magnitude;
}

/** Fade and noise softness against their hand values at CHECK_TEXEL; a WGSL or validation error fails both. */
export async function noiseCheck(): Promise<GpuCheckResult[]> {
    const { device } = await initGpu(document.createElement('canvas'));
    device.pushErrorScope('validation');
    const pipeline = accumulatePipeline(device, { format: 'rgba32float' });
    const run = (value: number, display: MosaicDisplay) =>
        accumulateOnce(device, pipeline, {
            values: [value, value, value, value],
            display,
            draw: NOISE_DRAW,
        });
    const faded = await run(FADE_VALUE, FADE_DISPLAY);
    const softened = await run(SOFTEN_VALUE, SOFTEN_DISPLAY);
    const error = await device.popErrorScope();
    if (error)
        return ['noise-fade', 'noise-soften'].map((name) => ({
            name,
            pass: false,
            detail: error.message,
        }));

    const [tx, ty] = CHECK_TEXEL;
    const texel = (ty * READBACK_ROW_BYTES) / 4 + tx * 4;
    const rgbOff = (sums: Float32Array, expected: number) =>
        Math.max(...Array.from(sums.subarray(texel, texel + 3), (c) => Math.abs(c - expected)));
    const fadedRgba = Array.from(faded.sums.subarray(texel, texel + 4));
    const softenedRgb = Array.from(softened.sums.subarray(texel, texel + 3));
    const softness = halfToFloat(softened.softnesses[(ty * READBACK_ROW_BYTES) / 2 + tx]);
    return [
        {
            name: 'noise-fade',
            pass: rgbOff(faded.sums, FADE_EXPECTED) <= CHECK_TOLERANCE && fadedRgba[3] === 1,
            detail: `texel (${tx}, ${ty}) = (${fadedRgba.join(', ')}), expected ${FADE_EXPECTED} in rgb and 1 in alpha`,
        },
        {
            name: 'noise-soften',
            pass:
                rgbOff(softened.sums, SOFTEN_EXPECTED) <= CHECK_TOLERANCE &&
                Math.abs(softness - SOFTEN_EXPECTED_SOFTNESS) <= SOFTNESS_TOLERANCE,
            detail: `rgb (${softenedRgb.join(', ')}), expected ${SOFTEN_EXPECTED}; softness ${softness}, expected ${SOFTEN_EXPECTED_SOFTNESS} ±${SOFTNESS_TOLERANCE}`,
        },
    ];
}
