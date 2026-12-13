/**
 * Runs in the page (imported through Vite by gpuCheck.ts): the real resolve shader over each of RESOLVE_CASES, one
 * texel of the composite pair onto a 1x1 rgba8unorm target, read back as bytes.
 */
import { initGpu } from '../../../../../packages/explorer/src/services/gpu/initGpu';
import { resolvePipeline } from '../../../../../packages/explorer/src/services/mosaicOverlay/gpu/pipelines';
import type { GpuCheckResult } from '../../../@types/GpuCheckResult';
import { RESOLVE_CASES, RESOLVE_TOLERANCE_BYTES } from '../../../gpuCheck.constants';
import { resolveOnce } from '../../harness/resolveOnce';

/** Each case's bytes against its hand values; a WGSL or validation error fails them all. */
export async function resolveCheck(): Promise<GpuCheckResult[]> {
    const { device } = await initGpu(document.createElement('canvas'));
    device.pushErrorScope('validation');
    const pipeline = resolvePipeline(device, 'rgba8unorm');
    const ran: number[][] = [];
    for (const check of RESOLVE_CASES) ran.push(await resolveOnce(device, pipeline, check));
    const error = await device.popErrorScope();
    return RESOLVE_CASES.map(({ name, bytes: expected }, k) => {
        if (error) return { name, pass: false, detail: error.message };
        const worst = Math.max(...ran[k].map((b, i) => Math.abs(b - expected[i])));
        return {
            name,
            pass: worst <= RESOLVE_TOLERANCE_BYTES,
            detail: `bytes (${ran[k].join(', ')}), expected (${expected.join(', ')}) ±${RESOLVE_TOLERANCE_BYTES}`,
        };
    });
}
