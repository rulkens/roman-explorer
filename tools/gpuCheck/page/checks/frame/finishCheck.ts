/**
 * Runs in the page (imported through Vite by gpuCheck.ts): the real resolve and output pass over a composite texel a
 * clear writes, so the colour reaches the finishing steps (tone and saturation in OKLab) as given, through the
 * half-float display target, read back from rgba32float.
 * Absent steps must give back the resolve without finishing steps; saturation 0, vibrance, the curve and contrast 2
 * land on hand values.
 */
import { initGpu } from '../../../../../packages/explorer/src/services/gpu/initGpu';
import {
    COMPOSITE_TARGET,
    LUMINANCE_TARGET,
    SOFTNESS_TARGET,
} from '../../../../../packages/explorer/src/services/mosaicOverlay/mosaicOverlay.constants';
import type { GpuCheckResult } from '../../../@types/GpuCheckResult';
import { FINISH_CASES, FINISH_TOLERANCE } from './finishCheck.constants';
import { clearedTexture } from '../../harness/clearedTexture';
import { resolvePair } from '../../harness/resolvePair';

/** Each case's resolved sRGB against its hand values; a WGSL or validation error fails them all. */
export async function finishCheck(): Promise<GpuCheckResult[]> {
    const { device } = await initGpu(document.createElement('canvas'));
    device.pushErrorScope('validation');
    const ran: number[][] = [];
    for (const {
        rgb: [r, g, b],
        display,
    } of FINISH_CASES) {
        const encoder = device.createCommandEncoder();
        const pair = [
            clearedTexture(encoder, device, COMPOSITE_TARGET.format, { r, g, b, a: 1 }),
            clearedTexture(encoder, device, SOFTNESS_TARGET.format, { r: 0, g: 0, b: 0, a: 0 }),
        ];
        // No luminance sample (g 0): the colour stands alone.
        const luminance = clearedTexture(encoder, device, LUMINANCE_TARGET.format, {
            r: 0,
            g: 0,
            b: 0,
            a: 0,
        });
        device.queue.submit([encoder.finish()]);
        ran.push(await resolvePair(device, display, pair, luminance));
    }
    const error = await device.popErrorScope();
    return FINISH_CASES.map(({ name, expected }, k) => {
        if (error) return { name, pass: false, detail: error.message };
        const worst = Math.max(...ran[k].map((c, i) => Math.abs(c - expected[i])));
        return {
            name,
            pass: worst <= FINISH_TOLERANCE,
            detail: `resolved sRGB (${ran[k].map((c) => c.toFixed(5)).join(', ')}), expected (${expected.join(', ')}) ±${FINISH_TOLERANCE}`,
        };
    });
}
