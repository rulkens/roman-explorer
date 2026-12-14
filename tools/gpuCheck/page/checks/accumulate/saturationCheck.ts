/**
 * Runs in the page (imported through Vite by gpuCheck.ts): saturated cores (spec C14). Through the overlay's own frame
 * (`groupOnce`): a +Infinity tap or a MASK_SATURATED bit sums its feathered sat into the luminance target's alpha,
 * and the output pass draws that share display white after the finish, gated by how near white the pixel already is;
 * MASK_FILLED alone stays ordinary. Then the
 * chroma blur and output pass over a synthetic screen (`chromaOutput`): a core's pixels leave the chroma taps, so its
 * halo keeps its colour.
 */
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import { initGpu } from '../../../../../packages/explorer/src/services/gpu/initGpu';
import { linearise } from '../../../../../packages/explorer/src/utils/color/linearise';
import type { GpuCheckResult } from '../../../@types/GpuCheckResult';
import { CHECK_DRAW, CHECK_OUTPUT_FORMAT, HALF_FLOAT_TOLERANCE } from '../../../gpuCheck.constants';
import { chromaOutput } from '../../harness/output/chromaOutput';
import { checkPipelines } from '../../harness/checkPipelines';
import { groupOnce } from '../../harness/groupOnce';
import {
    CHROMA_FIELD_DISPLAY,
    CHROMA_TOLERANCE,
    CHROMA_VIEW,
    FLAT_RGB,
} from '../frame/chromaCheck.constants';
import {
    CORE_HALF_PX,
    CORE_RGB,
    SATURATION_CASES,
    SATURATION_DISPLAY,
} from './saturationCheck.constants';

const offBy = (a: number[], b: number[]) => Math.max(...a.map((v, n) => Math.abs(v - b[n])));

export async function saturationCheck(): Promise<GpuCheckResult[]> {
    const { device } = await initGpu(document.createElement('canvas'));
    device.pushErrorScope('validation');
    const pipelines = checkPipelines(device, CHECK_OUTPUT_FORMAT);
    const outputs: Vec3[] = [];
    for (const { taps, mask, rest } of SATURATION_CASES) {
        const groups = SATURATION_DISPLAY.layers.map(({ filter }, g) => [
            g === 0
                ? { values: taps, mask, draw: { ...CHECK_DRAW, filter } }
                : { values: Array(4).fill(rest), draw: { ...CHECK_DRAW, filter } },
        ]);
        const { rgb } = await groupOnce(device, pipelines, SATURATION_DISPLAY, groups);
        outputs.push(linearise(rgb as Vec3));
    }
    const [width, height] = CHROMA_VIEW.size;
    const inCore = (i: number, j: number) =>
        Math.abs(i + 0.5 - width / 2) < CORE_HALF_PX &&
        Math.abs(j + 0.5 - height / 2) < CORE_HALF_PX;
    const halo = await chromaOutput(
        device,
        pipelines,
        CHROMA_FIELD_DISPLAY,
        CHROMA_VIEW,
        (i, j) => [...(inCore(i, j) ? CORE_RGB : FLAT_RGB), 1],
        (i, j) => (inCore(i, j) ? 1 : 0),
    );
    const error = await device.popErrorScope();
    /** Every pixel outside the core: its distance from the flat field's own colour. */
    const haloOff = Math.max(
        ...Array.from({ length: width * height }, (_, k) => {
            const [i, j] = [k % width, Math.floor(k / width)];
            if (inCore(i, j)) return 0;
            return offBy(linearise(Array.from(halo.subarray(k * 4, k * 4 + 3)) as Vec3), FLAT_RGB);
        }),
    );
    const cases = SATURATION_CASES.map(({ name, expected }, k) => {
        const worst = offBy(outputs[k], expected);
        return {
            name,
            pass: !error && worst <= HALF_FLOAT_TOLERANCE,
            detail: error
                ? error.message
                : `display-linear rgb (${outputs[k].map((c) => c.toFixed(5)).join(', ')}), expected (${expected.join(', ')}) ±${HALF_FLOAT_TOLERANCE}`,
        };
    });
    const haloResult = {
        name: 'sat-halo-keeps-colour',
        pass: !error && haloOff <= CHROMA_TOLERANCE,
        detail: error
            ? error.message
            : `worst display-linear error ${haloOff.toExponential(2)} (±${CHROMA_TOLERANCE}): every pixel outside the core keeps the field's colour`,
    };
    return [...cases, haloResult];
}
