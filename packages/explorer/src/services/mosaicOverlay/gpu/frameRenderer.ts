import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { RenderFrame } from '../../../@types/overlay/frame/RenderFrame';
import { chromaFrame } from '../../../utils/display/frame/chromaFrame';
import { contrastFrame } from '../../../utils/display/frame/contrastFrame';
import { COVERAGE_FILL_ARCSEC } from '../../../utils/display/frame/frame.constants';
import { LOCAL_CONTRAST_IDENTITY } from '../../../utils/display/display.constants';
import { frameViews } from '../../../utils/display/frame/frameViews';
import type { FrameDraws } from '../@types/FrameDraws';
import type { FullscreenPass } from '../@types/FullscreenPass';
import type { SizedTargets } from '../@types/SizedTargets';
import {
    BLUR_FRAME_BYTES,
    BLUR_SAMPLER,
    DISPLAY_BYTES,
    GROUP_TARGET,
    INITIAL_DRAW_CAPACITY,
    RECORD_STRIDE_BYTES,
    VIEW_BYTES,
} from '../mosaicOverlay.constants';
import { packBlurFrame } from '../utils/packBlurFrame';
import { packDisplay } from '../utils/packDisplay';
import { packView } from '../utils/packView';
import { viewBasis } from '../../../utils/sky/viewBasis';
import { blurPasses } from './passes/blurPasses';
import type { createHistogramCount } from './passes/createHistogramCount';
import { createAnchorPass } from './passes/createAnchorPass';
import { createChromaPasses } from './passes/createChromaPasses';
import { encodeFrame } from './encodeFrame';
import { outputBindGroup } from './passes/outputBindGroup';
import { outputGroupLayout } from './passes/outputGroupLayout';
import { encodeFullscreen } from './passes/encodeFullscreen';
import {
    accumulatePipeline,
    anchorPipeline,
    chromaPipelines,
    compositePipeline,
    localContrastPipelines,
    outputPipeline,
    resolvePipeline,
} from './pipelines';
import { viewTargets } from './viewTargets';

/**
 * The overlay's one pass list, canvas-free: `render` encodes the frame's `window` onto `target` (the caller submits).
 * Each of `frameViews` (the screen's, then local contrast's base view), its targets sized by its own window, goes
 * through `encodeFrame`, then `encodeFullscreen`'s tail: the blur of the base, the chroma blurs of the screen (colour
 * noise while its σ > 0, the coverage fill always) and the output pass. It owns the targets and buffers, resized and
 * grown here. `outputLayout` is the output pass's group 0, which the count pass shares.
 */
export function createFrameRenderer(device: GPUDevice, format: GPUTextureFormat) {
    const accumulate = accumulatePipeline(device, GROUP_TARGET);
    const composite = compositePipeline(device);
    const resolve = resolvePipeline(device);
    const outputLayout = outputGroupLayout(device);
    const output = outputPipeline(device, format, outputLayout);
    const blurs = localContrastPipelines(device);
    const usage = GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST;
    const uniform = (size: number, label: string) => device.createBuffer({ label, size, usage });
    /** `buffer`, or a larger one (doubling) when `records` records at the dynamic-offset stride do not fit. */
    const fit = (buffer: GPUBuffer, records: number): GPUBuffer => {
        if (records * RECORD_STRIDE_BYTES <= buffer.size) return buffer;
        buffer.destroy();
        return uniform(Math.max(records * RECORD_STRIDE_BYTES, 2 * buffer.size), buffer.label);
    };
    const displayBuffer = uniform(DISPLAY_BYTES, 'display-row');
    const contrastBuffer = uniform(BLUR_FRAME_BYTES, 'contrast-row');
    const sampler = device.createSampler(BLUR_SAMPLER);
    const anchors = createAnchorPass(device, anchorPipeline(device), displayBuffer);
    // Per view, in frameViews order: its view row and frame group, and its targets.
    const viewBuffers = ['screen', 'base'].map((v) => uniform(VIEW_BYTES, `${v}-view-row`));
    const frameGroups = viewBuffers.map((viewBuffer) =>
        device.createBindGroup({
            label: 'accumulate-frame-group',
            layout: accumulate.getBindGroupLayout(0),
            entries: [
                { binding: 0, resource: { buffer: viewBuffer } },
                { binding: 1, resource: { buffer: displayBuffer } },
            ],
        }),
    );
    const sizedAt = (size: Vec2) =>
        viewTargets(device, composite, resolve, displayBuffer, anchors.target, size);
    // The base exists from the first frame, so the output pass always has a blurred base to bind; while the step
    // draws the identity it is neither redrawn nor read.
    const sized: SizedTargets[] = [sizedAt([1, 1]), sizedAt([1, 1])];
    let blur = blurPasses(device, blurs, contrastBuffer, sized[1].display);
    // The colour noise blur and the coverage fill run the same passes at their own radii (spec C17).
    const chromaStages = chromaPipelines(device);
    const [chromaBlur, fillBlur] = [0, 1].map(() =>
        createChromaPasses(device, chromaStages, sized[0]),
    );
    let outputGroup: GPUBindGroup | null = null;
    let layerBuffer = uniform(INITIAL_DRAW_CAPACITY * RECORD_STRIDE_BYTES, 'layer-records');
    let groupBuffer = uniform(RECORD_STRIDE_BYTES, 'group-records');

    /** View `k`'s targets at `size`, rebuilt (with what reads them) only when the size changed. */
    function resize(k: number, [width, height]: Vec2): void {
        const { display } = sized[k];
        if (display.width === width && display.height === height) return;
        const { members, sums, softnesses, luminance, weakest } = sized[k];
        [members, sums, softnesses, luminance, weakest, display].forEach((t) => t.destroy());
        sized[k] = sizedAt([width, height]);
        if (k === 1) {
            blur.forEach(({ target }) => target.destroy());
            blur = blurPasses(device, blurs, contrastBuffer, sized[1].display);
        }
        outputGroup = null;
    }

    function render<S>(
        { view, window, display, opacity, inspect }: RenderFrame,
        draws: FrameDraws<S>,
        target: GPUTexture,
        encoder: GPUCommandEncoder,
    ): void {
        const contrast = display?.localContrast ?? LOCAL_CONTRAST_IDENTITY;
        const views = frameViews(view, window, contrast);
        views.forEach((v, k) => resize(k, v.window.size));
        const chroma = chromaFrame(view, window, display?.chroma.radius ?? 0);
        const rebuilt = [
            chromaBlur.update(chroma, sized[0]),
            fillBlur.update(chromaFrame(view, window, COVERAGE_FILL_ARCSEC), sized[0]),
        ];
        if (rebuilt.some(Boolean)) outputGroup = null;
        outputGroup ??= outputBindGroup(device, outputLayout, displayBuffer, sized[0], sampler, {
            contrast: { row: contrastBuffer, target: blur[1].target },
            chroma: chromaBlur,
            fill: fillBlur,
        });

        // Both views share the centre and rotation (contrastFrame), so one basis and one anchor per mesh.
        const m = viewBasis(view.centre, view.rotationDeg);
        views.forEach((v, k) =>
            device.queue.writeBuffer(viewBuffers[k], 0, packView(m, v.view, v.window)),
        );
        device.queue.writeBuffer(
            contrastBuffer,
            0,
            packBlurFrame(contrastFrame(view, window, contrast.radius)),
        );
        const plans = views.map((v) => (display ? draws.plan(v, display) : []));
        // Records in pass order: per view, every group's draws.
        const counts = plans.map((groups) => groups.flat().length);
        const sources = plans.flatMap((groups) => groups.flat());
        let anchor: FullscreenPass | null = null;
        if (display) {
            const packed = packDisplay(
                display,
                opacity,
                inspect,
                sources.map((source) => draws.record(source, m, display)),
            );
            layerBuffer = fit(layerBuffer, sources.length);
            groupBuffer = fit(groupBuffer, display.groupWeights.length);
            device.queue.writeBuffer(displayBuffer, 0, packed.display);
            if (sources.length) device.queue.writeBuffer(layerBuffer, 0, packed.layers);
            if (packed.groups.length) device.queue.writeBuffer(groupBuffer, 0, packed.groups);
            anchor = anchors.passOver(packed.anchors);
        }

        const drawLayout = accumulate.getBindGroupLayout(1);
        plans.forEach((groups, k) =>
            encodeFrame(device, encoder, {
                anchor,
                accumulate,
                composite,
                resolve,
                ...sized[k],
                frameGroup: frameGroups[k],
                groupBuffer,
                firstRecord: counts.slice(0, k).reduce((sum, n) => sum + n, 0),
                groupCounts: groups.map((group) => group.length),
                sourceGroup: (r) => draws.bindGroup(sources[r], drawLayout, layerBuffer),
                sourceMesh: (r) => draws.mesh(sources[r]),
            }),
        );
        const final: FullscreenPass = { pipeline: output, group: outputGroup, target };
        encodeFullscreen(encoder, [
            ...(views.length > 1 ? blur : []),
            ...(chroma.sigmaPx > 0 ? chromaBlur.passes : []),
            ...fillBlur.passes,
            final,
        ]);
    }

    return {
        outputLayout,
        render,
        /** The count pass over the last rendered frame (its output group and screen size); a no-op before one. */
        encodeCount(
            encoder: GPUCommandEncoder,
            count: ReturnType<typeof createHistogramCount>,
        ): void {
            const { width, height } = sized[0].display;
            if (outputGroup) count.encode(encoder, outputGroup, [width, height]);
        },
    };
}
