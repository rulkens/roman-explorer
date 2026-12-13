/**
 * Runs in the page (imported through Vite by gpuCheck.ts): the accumulate shader's σ path on a chunk draw. The fade
 * scales n by smoothstep(0, k, (v − sky) / σ) with the drawn level's σ; noise softening stretches with
 * noiseSigmas · σ / spread · gain from level 0's σ and writes that softness to the r16float target the resolve reads.
 * Placement: a chunk samples σ at its own part of the core (coreRect), not at its uv over the whole grid.
 */
import { initGpu } from '../../../packages/explorer/src/services/gpu/initGpu';
import { accumulatePipeline } from '../../../packages/explorer/src/services/mosaicOverlay/gpu/pipelines';
import type { LevelImage } from '@roman-explorer/data/@types/levels/LevelImage';
import type { MosaicDisplay } from '../../../packages/explorer/src/@types/mosaic/MosaicDisplay';
import type { OverlayDraw } from '../../../packages/explorer/src/services/mosaicOverlay/@types/OverlayDraw';
import type { GpuCheckResult } from '../@types/GpuCheckResult';
import { accumulateOnce } from './accumulateOnce';
import {
    CHECK_TEXEL,
    CHECK_TOLERANCE,
    FADE_DISPLAY,
    FADE_EXPECTED,
    FADE_VALUE,
    NOISE_DRAW,
    NOISE_SIGMA,
    NO_SIGMA,
    PLACEMENT_DRAW,
    PLACEMENT_EXPECTED_SOFTNESS,
    PLACEMENT_SIGMA,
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
    // Each case binds σ only where its step reads it, so a swapped binding fails the check.
    const run = (
        value: number,
        display: MosaicDisplay,
        sigma: LevelImage,
        stretchSigma: LevelImage,
        draw: OverlayDraw = NOISE_DRAW,
    ) =>
        accumulateOnce(device, pipeline, {
            values: [value, value, value, value],
            display,
            draw,
            sigma,
            stretchSigma,
        });
    const faded = await run(FADE_VALUE, FADE_DISPLAY, NOISE_SIGMA, NO_SIGMA);
    const softened = await run(SOFTEN_VALUE, SOFTEN_DISPLAY, NO_SIGMA, NOISE_SIGMA);
    const placed = await run(
        SOFTEN_VALUE,
        SOFTEN_DISPLAY,
        NO_SIGMA,
        PLACEMENT_SIGMA,
        PLACEMENT_DRAW,
    );
    const error = await device.popErrorScope();
    if (error)
        return ['noise-fade', 'noise-soften', 'noise-placement'].map((name) => ({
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
    const softnessAt = (halves: Uint16Array) =>
        halfToFloat(halves[(ty * READBACK_ROW_BYTES) / 2 + tx]);
    const softness = softnessAt(softened.softnesses);
    const placedSoftness = softnessAt(placed.softnesses);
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
        {
            name: 'noise-placement',
            pass: Math.abs(placedSoftness - PLACEMENT_EXPECTED_SOFTNESS) <= SOFTNESS_TOLERANCE,
            detail: `softness ${placedSoftness}, expected ${PLACEMENT_EXPECTED_SOFTNESS} ±${SOFTNESS_TOLERANCE}`,
        },
    ];
}
