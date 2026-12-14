/**
 * Runs in the page (imported through Vite by gpuCheck.ts): the real accumulate shader subtracting a draw's tilted
 * background, (constant, d/du, d/dv) about the chunk interior's centre, from a constant chunk; the sample at
 * CHECK_TEXEL against the hand value.
 */
import { initGpu } from '../../../../../packages/explorer/src/services/gpu/initGpu';
import { accumulatePipeline } from '../../../../../packages/explorer/src/services/mosaicOverlay/gpu/pipelines';
import type { GpuCheckResult } from '../../../@types/GpuCheckResult';
import { accumulateOnce } from '../../harness/accumulateOnce';
import { readTexture } from '../../harness/readTexture';
import {
    BACKGROUND_CORE,
    BACKGROUND_EXPECTED,
    BACKGROUND_PLANE,
    CHECK_DISPLAY,
    CHECK_DRAW,
    CHECK_TARGET_PX,
    CHECK_TEXEL,
    CHECK_TOLERANCE,
    READBACK_ROW_BYTES,
} from '../../../gpuCheck.constants';

export async function backgroundCheck(): Promise<GpuCheckResult[]> {
    const { device } = await initGpu(document.createElement('canvas'));
    device.pushErrorScope('validation');
    const target = device.createTexture({
        label: 'gpucheck-accumulate-target',
        size: [CHECK_TARGET_PX, CHECK_TARGET_PX],
        format: 'rgba32float',
        usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
    });
    const draw = { ...CHECK_DRAW, background: BACKGROUND_PLANE };
    accumulateOnce(
        device,
        accumulatePipeline(device, { format: 'rgba32float' }),
        { display: CHECK_DISPLAY, members: [{ values: BACKGROUND_CORE, draw }] },
        target,
    );
    const rows = new Float32Array(await readTexture(device, target));
    const error = await device.popErrorScope();
    const [tx, ty] = CHECK_TEXEL;
    const n = rows[(ty * READBACK_ROW_BYTES) / 4 + tx * 4];
    return [
        {
            name: 'background-plane',
            pass: !error && Math.abs(n - BACKGROUND_EXPECTED) <= CHECK_TOLERANCE,
            detail: error
                ? error.message
                : `texel (${tx}, ${ty}) n = ${n}, expected ${BACKGROUND_EXPECTED} ±${CHECK_TOLERANCE}`,
        },
    ];
}
