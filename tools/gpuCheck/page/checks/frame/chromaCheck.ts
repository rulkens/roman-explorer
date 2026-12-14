/**
 * Runs in the page (imported through Vite by gpuCheck.ts): the chroma fade through the overlay's own frame
 * (`groupOnce`): accumulate's colour SNR, the composite's weakest-SNR min, the resolve's fade to grey at the pixel's
 * own luma. Read at the resolve's display-linear target against hand values.
 */
import { initGpu } from '../../../../../packages/explorer/src/services/gpu/initGpu';
import type { GpuCheckResult } from '../../../@types/GpuCheckResult';
import { CHECK_OUTPUT_FORMAT, HALF_FLOAT_TOLERANCE, NOISE_DRAW } from '../../../gpuCheck.constants';
import { checkPipelines } from '../../harness/checkPipelines';
import { groupOnce } from '../../harness/groupOnce';
import { CHROMA_CASES } from './chromaCheck.constants';

export async function chromaCheck(): Promise<GpuCheckResult[]> {
    const { device } = await initGpu(document.createElement('canvas'));
    device.pushErrorScope('validation');
    const pipelines = checkPipelines(device, CHECK_OUTPUT_FORMAT);
    const resolved: number[][] = [];
    for (const { display, values } of CHROMA_CASES) {
        const groups = display.layers.map((layer, g) => [
            {
                values: Array<number>(4).fill(values[g]),
                draw: { ...NOISE_DRAW, filter: layer.filter },
            },
        ]);
        resolved.push((await groupOnce(device, pipelines, display, groups)).linear);
    }
    const error = await device.popErrorScope();
    return CHROMA_CASES.map(({ name, expected }, k) => {
        const worst = Math.max(...expected.map((e, n) => Math.abs(resolved[k][n] - e)));
        return {
            name,
            pass: !error && worst <= HALF_FLOAT_TOLERANCE,
            detail: error
                ? error.message
                : `display-linear rgb (${resolved[k].map((c) => c.toFixed(5)).join(', ')}), expected (${expected.join(', ')}) ±${HALF_FLOAT_TOLERANCE}`,
        };
    });
}
