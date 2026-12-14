/**
 * Runs in the page (imported through Vite by gpuCheck.ts): the chroma fade through the overlay's own frame
 * (`groupOnce`): accumulate's colour SNR, the composite's weakest-SNR min, the resolve's fade to grey at the pixel's
 * own luma, against hand values. Then the chroma blur and the output pass over synthetic screens (`chromaOutput`):
 * luma exact, a flat colour kept, a checkerboard of two hues averaged flat at factor 4, a hole tinting no rim, radius
 * 0 the identity; the coverage fill lending a sliver its neighbours' hue at its own luma, and grey where no pixel is
 * confident.
 */
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import { initGpu } from '../../../../../packages/explorer/src/services/gpu/initGpu';
import type { GpuCheckResult } from '../../../@types/GpuCheckResult';
import { CHECK_OUTPUT_FORMAT, HALF_FLOAT_TOLERANCE, NOISE_DRAW } from '../../../gpuCheck.constants';
import { checkPipelines } from '../../harness/checkPipelines';
import { groupOnce } from '../../harness/groupOnce';
import { linearise } from '../../../../../packages/explorer/src/utils/color/linearise';
import { LUMA } from '../../../../../packages/explorer/src/services/mosaicOverlay/mosaicOverlay.constants';
import { chromaOutput } from '../../harness/output/chromaOutput';
import {
    CHECKER_CELL_PX,
    CHECKER_DISPLAY,
    CHECKER_HUE,
    CHECKER_OFFSET_PX,
    CHROMA_CASES,
    CHROMA_FIELD_DISPLAY,
    CHROMA_HOLE_HALF_PX,
    CHROMA_TOLERANCE,
    CHROMA_VIEW,
    FLAT_RGB,
    NEAR_FULL_COVERAGE,
    PARTIAL_COVERAGE,
    SLIVER_CHROMA_TOLERANCE,
    SLIVER_HALF_PX,
    SLIVER_RGBA,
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
    const inSliver = (i: number) => Math.abs(i + 0.5 - cx) < SLIVER_HALF_PX;
    const sliver = (i: number) => (inSliver(i) ? SLIVER_RGBA : flat());
    const covered = (coverage: number) => (i: number, j: number) => [
        ...varied(i, j).slice(0, 3),
        coverage,
    ];
    const otherHue = CHECKER_HUE.map((v) => (v * luma(FLAT_RGB)) / luma(CHECKER_HUE));
    const cell = (k: number) => Math.floor((k + CHECKER_OFFSET_PX) / CHECKER_CELL_PX);
    const checker = (i: number, j: number) => [
        ...((cell(i) + cell(j)) % 2 ? otherHue : FLAT_RGB),
        1,
    ];
    const checkerMean = FLAT_RGB.map((v, n) => (v + otherHue[n]) / 2);
    const off = { ...CHROMA_FIELD_DISPLAY, chroma: { radius: 0, fade: 0 } };
    const run = (display: typeof CHROMA_FIELD_DISPLAY, picture: typeof varied) =>
        chromaOutput(device, pipelines, display, CHROMA_VIEW, picture);
    const outputs = {
        luma: await run(CHROMA_FIELD_DISPLAY, varied),
        flat: await run(CHROMA_FIELD_DISPLAY, flat),
        checker: await run(CHECKER_DISPLAY, checker),
        hole: await run(CHROMA_FIELD_DISPLAY, holed),
        off: await run(off, varied),
        nearFull: await run(off, covered(NEAR_FULL_COVERAGE)),
        sliver: await run(off, sliver),
        partial: await run(off, covered(PARTIAL_COVERAGE)),
        offHole: await run(off, holed),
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
    const band = cells.filter(([i]) => inSliver(i));
    const grey = (y: number) => [y, y, y];
    const worst = (over: number[][], f: (i: number, j: number) => number) =>
        Math.max(...over.map(([i, j]) => f(i, j)));
    const offBy = (a: number[], b: number[]) => Math.max(...a.map((v, n) => Math.abs(v - b[n])));
    const field = [
        [
            'chroma-luma-exact',
            worst(cells, (i, j) => Math.abs(luma(at(outputs.luma, i, j)) - luma(varied(i, j)))),
        ],
        ['chroma-flat-identity', worst(cells, (i, j) => offBy(at(outputs.flat, i, j), FLAT_RGB))],
        // Equal lumas, so the flat chroma times each pixel's own luma is the two hues' mean.
        [
            'chroma-checker-flat',
            worst(cells, (i, j) => offBy(at(outputs.checker, i, j), checkerMean)),
        ],
        ['chroma-hole-rim', worst(rim, (i, j) => offBy(at(outputs.hole, i, j), FLAT_RGB))],
        ['chroma-off-identity', worst(cells, (i, j) => offBy(at(outputs.off, i, j), varied(i, j)))],
        [
            'coverage-full-identity',
            worst(cells, (i, j) => offBy(at(outputs.nearFull, i, j), varied(i, j))),
        ],
        [
            'coverage-isolated-neutral',
            worst(cells, (i, j) => offBy(at(outputs.partial, i, j), grey(luma(varied(i, j))))),
        ],
        ['coverage-hole-rim', worst(rim, (i, j) => offBy(at(outputs.offHole, i, j), FLAT_RGB))],
    ] as const;
    const hue = (c: number[]) => c.map((v) => v / luma(c));
    const sliverHue = worst(band, (i, j) => offBy(hue(at(outputs.sliver, i, j)), hue(FLAT_RGB)));
    const sliverLuma = worst(band, (i, j) =>
        Math.abs(luma(at(outputs.sliver, i, j)) - luma(SLIVER_RGBA)),
    );
    const sliverResult = {
        name: 'coverage-sliver-takes-neighbour-hue',
        pass: !error && sliverHue <= SLIVER_CHROMA_TOLERANCE && sliverLuma <= CHROMA_TOLERANCE,
        detail: error
            ? error.message
            : `worst chroma error ${sliverHue.toExponential(2)} (±${SLIVER_CHROMA_TOLERANCE}), luma ${sliverLuma.toExponential(2)} (±${CHROMA_TOLERANCE})`,
    };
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
    return [...fadeResults, ...fieldResults, sliverResult];
}
