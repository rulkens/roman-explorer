/**
 * Runs in the page (imported through Vite by gpuCheck.ts): local contrast through the overlay's own blur passes
 * (`blurPasses`) and output pass (`encodeFullscreen`), over synthetic display targets for the screen and for the base
 * view `contrastFrame` lays out, both drawn from one picture in screen coordinates. Read back from rgba32float.
 */
import { requestGpuDevice } from '../../../../../packages/explorer/src/services/gpu/requestGpuDevice';
import type { MosaicDisplay } from '../../../../../packages/explorer/src/@types/mosaic/display/MosaicDisplay';
import { blurPasses } from '../../../../../packages/explorer/src/services/mosaicOverlay/gpu/passes/blurPasses';
import { encodeFullscreen } from '../../../../../packages/explorer/src/services/mosaicOverlay/gpu/passes/encodeFullscreen';
import { outputBindGroup } from '../../../../../packages/explorer/src/services/mosaicOverlay/gpu/passes/outputBindGroup';
import {
    CHROMA_TARGET,
    BLUR_SAMPLER,
    LUMINANCE_TARGET,
} from '../../../../../packages/explorer/src/services/mosaicOverlay/mosaicOverlay.constants';
import { packBlurFrame } from '../../../../../packages/explorer/src/services/mosaicOverlay/utils/packBlurFrame';
import { packDisplay } from '../../../../../packages/explorer/src/services/mosaicOverlay/utils/packDisplay';
import { CLIP_INSPECT_OFF } from '../../../../../packages/explorer/src/utils/mosaic/histogram/histogram.constants';
import { linearise } from '../../../../../packages/explorer/src/utils/color/linearise';
import { contrastFrame } from '../../../../../packages/explorer/src/utils/display/frame/contrastFrame';
import { fullWindow } from '../../../../../packages/explorer/src/utils/display/frame/fullWindow';
import type { GpuCheckResult } from '../../../@types/GpuCheckResult';
import { CHECK_OPACITY, CHECK_OUTPUT_FORMAT } from '../../../gpuCheck.constants';
import { blankBlur } from '../../harness/output/blankBlur';
import { checkPipelines } from '../../harness/checkPipelines';
import { gpuBuffer } from '../../harness/gpuBuffer';
import { readTexture } from '../../harness/readTexture';
import {
    BASE_DISPLAY,
    BASE_TOLERANCE,
    COMPRESS_DISPLAY,
    CONTRAST_RADIUS,
    CONTRAST_ROW_BYTES,
    CONTRAST_TOLERANCE,
    CONTRAST_VIEW,
    EDGE_GREYS,
    FLAT_GREY,
    FLAT_SRGB,
    HOLE_HALF_PX,
    IDENTITY_DISPLAY,
    IDENTITY_RGB,
    IDENTITY_SRGB,
} from './contrastCheck.constants';

/** Abramowitz & Stegun 7.1.26 (error < 1.5e-7): Φ(x) = (1 + erf(x / √2)) / 2. */
function normalCdf(x: number): number {
    const z = Math.abs(x) / Math.SQRT2;
    const t = 1 / (1 + 0.3275911 * z);
    const poly =
        t * (0.2548296 + t * (-0.2844967 + t * (1.4214137 + t * (-1.453152 + t * 1.0614054))));
    const erf = 1 - poly * Math.exp(-z * z);
    return x < 0 ? (1 - erf) / 2 : (1 + erf) / 2;
}

export async function contrastCheck(): Promise<GpuCheckResult[]> {
    const device = await requestGpuDevice();
    device.pushErrorScope('validation');
    const pipelines = checkPipelines(device, CHECK_OUTPUT_FORMAT);
    const frame = contrastFrame(CONTRAST_VIEW, fullWindow(CONTRAST_VIEW), CONTRAST_RADIUS);
    const [width, height] = CONTRAST_VIEW.size;
    const [baseWidth, baseHeight] = frame.view.size;
    const [cx, cy] = [width / 2, height / 2];
    const contrastRow = gpuBuffer(
        device,
        packBlurFrame(frame),
        GPUBufferUsage.UNIFORM,
        'gpucheck-contrast-row',
    );

    /** An rgba32float texture whose texel at screen point (x, y) holds `picture(x, y)`; the base's texel centres are
     * taken to the screen through the inverse of the uv map. */
    const texture = (base: boolean, picture: (x: number, y: number) => number[]) => {
        const [w, h] = base ? [baseWidth, baseHeight] : [width, height];
        const data = new Float32Array(w * h * 4);
        for (let j = 0; j < h; j++)
            for (let i = 0; i < w; i++) {
                const x = base ? ((i + 0.5) / w - frame.uvOffset[0]) / frame.uvScale[0] : i + 0.5;
                const y = base ? ((j + 0.5) / h - frame.uvOffset[1]) / frame.uvScale[1] : j + 0.5;
                data.set(picture(x, y), (j * w + i) * 4);
            }
        const t = device.createTexture({
            label: base ? 'gpucheck-base-display-target' : 'gpucheck-display-target',
            size: [w, h],
            format: 'rgba32float',
            usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
        });
        device.queue.writeTexture({ texture: t }, data, { bytesPerRow: w * 16 }, [w, h]);
        return t;
    };
    /** The frame's blur of `base` and output pass over `screen`; the output's rgba, row-major. */
    const run = async (shown: MosaicDisplay, screen: GPUTexture, base: GPUTexture) => {
        const target = device.createTexture({
            label: 'gpucheck-output-target',
            size: [width, height],
            format: CHECK_OUTPUT_FORMAT,
            usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
        });
        const blur = blurPasses(device, pipelines.blurs, contrastRow, base);
        const displayRow = gpuBuffer(
            device,
            packDisplay(shown, CHECK_OPACITY, CLIP_INSPECT_OFF, []).display,
            GPUBufferUsage.UNIFORM,
            'gpucheck-display-row',
        );
        // No chroma blurs: zero rows (σ 0) and blank targets; full coverage never reads the fill.
        // Zero-initialised: no saturation.
        const luminance = device.createTexture({
            label: 'gpucheck-luminance-target',
            size: [width, height],
            format: LUMINANCE_TARGET.format,
            usage: GPUTextureUsage.TEXTURE_BINDING,
        });
        const group = outputBindGroup(
            device,
            pipelines.outputLayout,
            displayRow,
            { display: screen, luminance },
            device.createSampler(BLUR_SAMPLER),
            {
                contrast: { row: contrastRow, target: blur[1].target },
                chroma: blankBlur(device, CHROMA_TARGET.format),
                fill: blankBlur(device, CHROMA_TARGET.format),
            },
        );
        const encoder = device.createCommandEncoder();
        encodeFullscreen(encoder, [...blur, { pipeline: pipelines.output, group, target }]);
        device.queue.submit([encoder.finish()]);
        const out = new Float32Array(await readTexture(device, target, CONTRAST_ROW_BYTES));
        luminance.destroy();
        return out;
    };
    const at = (out: Float32Array, i: number, j: number) =>
        Array.from(out.subarray((j * width + i) * 4, (j * width + i) * 4 + 3));
    const grey = (g: number) => [g, g, g, 1];
    const pixels = Array.from({ length: width * height }, (_, k) => [
        k % width,
        Math.floor(k / width),
    ]);

    // A base step on a base pixel boundary near the screen centre, at screen x `edge`.
    const edge = (Math.round(baseWidth / 2) / baseWidth - frame.uvOffset[0]) / frame.uvScale[0];
    const stepped = (x: number) => grey(x < edge ? EDGE_GREYS[0] : EDGE_GREYS[1]);
    const inHole = (x: number, y: number) =>
        Math.abs(x - cx) < HOLE_HALF_PX && Math.abs(y - cy) < HOLE_HALF_PX;
    const holed = (x: number, y: number) => (inHole(x, y) ? [0, 0, 0, 0] : grey(FLAT_GREY));

    const identity = await run(
        IDENTITY_DISPLAY,
        texture(false, () => [...IDENTITY_RGB, 1]),
        texture(true, stepped),
    );
    const flat = await run(
        COMPRESS_DISPLAY,
        texture(false, () => grey(FLAT_GREY)),
        texture(true, () => grey(FLAT_GREY)),
    );
    const across = await run(BASE_DISPLAY, texture(false, stepped), texture(true, stepped));
    const hole = await run(COMPRESS_DISPLAY, texture(false, holed), texture(true, holed));
    const error = await device.popErrorScope();

    const worstOver = (cells: number[][], out: Float32Array, expected: number[]) =>
        Math.max(
            ...cells.flatMap(([i, j]) => at(out, i, j).map((c, n) => Math.abs(c - expected[n]))),
        );
    const srgbDecode = (c: number) => linearise([c, c, c])[0];
    const [lo, hi] = EDGE_GREYS.map(Math.log2);
    // σ in screen px: sigmaPx base pixels, each 1 / (uvScale · baseWidth) screen px.
    const sigmaScreen = frame.sigmaPx / (frame.uvScale[0] * baseWidth);
    const row = Math.floor(cy);
    const baseErrors = Array.from({ length: width }, (_, i) => {
        const b = Math.log2(srgbDecode(at(across, i, row)[0]));
        return Math.abs(b - (lo + (hi - lo) * normalCdf((i + 0.5 - edge) / sigmaScreen)));
    });
    const rim = pixels.filter(
        ([i, j]) =>
            !inHole(i + 0.5, j + 0.5) &&
            [
                [1, 0],
                [-1, 0],
                [0, 1],
                [0, -1],
            ].some(([di, dj]) => inHole(i + di + 0.5, j + dj + 0.5)),
    );
    const flatSrgb = [FLAT_SRGB, FLAT_SRGB, FLAT_SRGB];
    const results = [
        [
            'contrast-absent-identity',
            worstOver(pixels, identity, IDENTITY_SRGB),
            CONTRAST_TOLERANCE,
            'sRGB',
        ],
        [
            'contrast-flat-to-the-edge',
            worstOver(pixels, flat, flatSrgb),
            CONTRAST_TOLERANCE,
            'sRGB',
        ],
        ['contrast-edge-gaussian', Math.max(...baseErrors), BASE_TOLERANCE, 'log2 base'],
        ['contrast-hole-rim', worstOver(rim, hole, flatSrgb), CONTRAST_TOLERANCE, 'sRGB'],
    ] as const;
    return results.map(([name, worst, tolerance, unit]) => ({
        name,
        pass: !error && worst <= tolerance,
        detail: error
            ? error.message
            : `worst ${unit} error ${worst.toExponential(2)} (±${tolerance}), base ${baseWidth} × ${baseHeight}, σ ${frame.sigmaPx.toFixed(3)} base px`,
    }));
}
