/**
 * Runs in the page (imported through Vite by gpuCheck.ts): the chroma fade through the overlay's own frame
 * (`groupOnce`): accumulate's colour SNR, the composite's weakest-SNR min, the resolve's fade to grey at the pixel's
 * own luma, against hand values. Then the chroma blur and the output pass over synthetic screens (`chromaOutput`):
 * luma exact, a flat colour kept, a hole tinting no rim, radius 0 the identity.
 */
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import { initGpu } from '../../../../../packages/explorer/src/services/gpu/initGpu';
import type { GpuCheckResult } from '../../../@types/GpuCheckResult';
import { CHECK_OUTPUT_FORMAT, HALF_FLOAT_TOLERANCE, NOISE_DRAW } from '../../../gpuCheck.constants';
import { checkPipelines } from '../../harness/checkPipelines';
import { groupOnce } from '../../harness/groupOnce';
import { linearise } from '../../../../../packages/explorer/src/utils/color/linearise';
import { LUMA } from '../../../../../packages/explorer/src/services/mosaicOverlay/mosaicOverlay.constants';
import { chromaOutput } from '../../harness/chromaOutput';
import {
    CHROMA_CASES,
    CHROMA_FIELD_DISPLAY,
    CHROMA_HOLE_HALF_PX,
    CHROMA_TOLERANCE,
    CHROMA_VIEW,
    FLAT_RGB,
} from './chromaCheck.constants';

/** A varied field below 1 (so the finish's clip never acts), full coverage. */
const varied = (i: number, j: number) => [
    0.2 + (0.5 * i) / 64,
    0.15 + (0.3 * j) / 32,
    0.1 + (0.4 * ((i * 7 + j * 3) % 11)) / 11,
    1,
];
const luma = (c: number[]) => c[0] * LUMA[0] + c[1] * LUMA[1] + c[2] * LUMA[2];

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
    const [width, height] = CHROMA_VIEW.size;
    const [cx, cy] = [width / 2, height / 2];
    const inHole = (i: number, j: number) =>
        Math.abs(i + 0.5 - cx) < CHROMA_HOLE_HALF_PX &&
        Math.abs(j + 0.5 - cy) < CHROMA_HOLE_HALF_PX;
    const flat = () => [...FLAT_RGB, 1];
    const holed = (i: number, j: number) => (inHole(i, j) ? [0, 0, 0, 0] : flat());
    const run = (display: typeof CHROMA_FIELD_DISPLAY, picture: typeof varied) =>
        chromaOutput(device, pipelines, display, CHROMA_VIEW, picture);
    const outputs = {
        luma: await run(CHROMA_FIELD_DISPLAY, varied),
        flat: await run(CHROMA_FIELD_DISPLAY, flat),
        hole: await run(CHROMA_FIELD_DISPLAY, holed),
        off: await run({ ...CHROMA_FIELD_DISPLAY, chroma: { radius: 0, fade: 0 } }, varied),
    };
    const error = await device.popErrorScope();
    /** Output pixel (i, j), sRGB decoded to display-linear. */
    const at = (out: Float32Array, i: number, j: number) =>
        linearise(Array.from(out.subarray((j * width + i) * 4, (j * width + i) * 4 + 3)) as Vec3);
    const cells = Array.from({ length: width * height }, (_, k) => [
        k % width,
        Math.floor(k / width),
    ]);
    const rim = cells.filter(
        ([i, j]) =>
            !inHole(i, j) &&
            [
                [1, 0],
                [-1, 0],
                [0, 1],
                [0, -1],
            ].some(([di, dj]) => inHole(i + di, j + dj)),
    );
    const worst = (over: number[][], f: (i: number, j: number) => number) =>
        Math.max(...over.map(([i, j]) => f(i, j)));
    const offBy = (a: number[], b: number[]) => Math.max(...a.map((v, n) => Math.abs(v - b[n])));
    const field = [
        [
            'chroma-luma-exact',
            worst(cells, (i, j) => Math.abs(luma(at(outputs.luma, i, j)) - luma(varied(i, j)))),
        ],
        ['chroma-flat-identity', worst(cells, (i, j) => offBy(at(outputs.flat, i, j), FLAT_RGB))],
        ['chroma-hole-rim', worst(rim, (i, j) => offBy(at(outputs.hole, i, j), FLAT_RGB))],
        ['chroma-off-identity', worst(cells, (i, j) => offBy(at(outputs.off, i, j), varied(i, j)))],
    ] as const;
    const fieldResults = field.map(([name, off]) => ({
        name,
        pass: !error && off <= CHROMA_TOLERANCE,
        detail: error
            ? error.message
            : `worst display-linear error ${off.toExponential(2)} (±${CHROMA_TOLERANCE})`,
    }));
    const fadeResults = CHROMA_CASES.map(({ name, expected }, k) => {
        const worst = Math.max(...expected.map((e, n) => Math.abs(resolved[k][n] - e)));
        return {
            name,
            pass: !error && worst <= HALF_FLOAT_TOLERANCE,
            detail: error
                ? error.message
                : `display-linear rgb (${resolved[k].map((c) => c.toFixed(5)).join(', ')}), expected (${expected.join(', ')}) ±${HALF_FLOAT_TOLERANCE}`,
        };
    });
    return [...fadeResults, ...fieldResults];
}
