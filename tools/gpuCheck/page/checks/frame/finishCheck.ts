/**
 * Runs in the page (imported through Vite by gpuCheck.ts): the real resolve and output pass over a composite texel a
 * clear writes, so the colour reaches the finishing steps (tone and saturation in OKLab) as given, through the
 * half-float display target, read back from rgba32float.
 * Absent steps must give back the resolve without finishing steps; saturation 0, vibrance, the curve and contrast 2
 * land on hand values.
 */
import { initGpu } from '../../../../../packages/explorer/src/services/gpu/initGpu';
import type { GpuCheckResult } from '../../../@types/GpuCheckResult';
import { CHECK_OUTPUT_FORMAT, CHECK_TEXEL, READBACK_ROW_BYTES } from '../../../gpuCheck.constants';
import { FINISH_CASES, FINISH_TOLERANCE } from './finishCheck.constants';
import { checkPipelines } from '../../harness/checkPipelines';
import { resolveTexel } from '../../harness/resolveTexel';

/** Each case's resolved sRGB against its hand values; a WGSL or validation error fails them all. */
export async function finishCheck(): Promise<GpuCheckResult[]> {
    const { device } = await initGpu(document.createElement('canvas'));
    device.pushErrorScope('validation');
    const pipelines = checkPipelines(device, CHECK_OUTPUT_FORMAT);
    const [tx, ty] = CHECK_TEXEL;
    const at = (ty * READBACK_ROW_BYTES) / 4 + tx * 4;
    const ran: number[][] = [];
    for (const {
        rgb: [r, g, b],
        display,
    } of FINISH_CASES) {
        const texel = { summed: { r, g, b, a: 1 }, softness: 0, display };
        const rows = new Float32Array(
            await resolveTexel(device, pipelines, texel, CHECK_OUTPUT_FORMAT),
        );
        ran.push(Array.from(rows.subarray(at, at + 3)));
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
