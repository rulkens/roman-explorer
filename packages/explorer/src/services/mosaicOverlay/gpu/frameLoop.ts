import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { GpuContext } from '../../../@types/overlay/GpuContext';
import type { OverlayHost } from '../../../@types/overlay/OverlayHost';
import { contrastFrame } from '../../../utils/display/contrastFrame';
import { devicePx } from '../../../utils/display/devicePx';
import { LOCAL_CONTRAST_IDENTITY } from '../../../utils/display/display.constants';
import { frameViews } from '../../../utils/display/frameViews';
import type { DrawPlan } from '../@types/DrawPlan';
import type { FullscreenPass } from '../@types/FullscreenPass';
import type { OverlayState } from '../@types/OverlayState';
import type { SizedTargets } from '../@types/SizedTargets';
import {
    LOCAL_CONTRAST_BYTES,
    LOCAL_CONTRAST_SAMPLER,
    DISPLAY_BYTES,
    GROUP_TARGET,
    INITIAL_DRAW_CAPACITY,
    RECORD_STRIDE_BYTES,
    VIEW_BYTES,
} from '../mosaicOverlay.constants';
import { packContrast } from '../utils/packContrast';
import { packDisplay } from '../utils/packDisplay';
import { packView } from '../utils/packView';
import { planDraws } from '../utils/planDraws';
import { viewAnchor } from '../utils/viewAnchor';
import { viewBasis } from '../utils/viewBasis';
import { blurPasses } from './blurPasses';
import { createAnchorPass } from './createAnchorPass';
import { encodeFrame } from './encodeFrame';
import { encodeFullscreen } from './encodeFullscreen';
import {
    accumulatePipeline,
    anchorPipeline,
    blurPipelines,
    compositePipeline,
    outputPipeline,
    resolvePipeline,
} from './pipelines';
import type { createSceneMeshes } from './sceneMeshes';
import type { createTextures } from './textures';
import { viewTargets } from './viewTargets';

/**
 * A requestAnimationFrame loop that reads `host.readView()` and redraws only when the view moved or `state.dirty`.
 * Started after Aladin's own loop (the overlay is created after `A.aladin()`), so it runs after Aladin's frame
 * and never lags it (ADR 0001). Returns `stop`. It owns the targets and buffers (resized and grown here). A frame
 * draws each of `frameViews` through `encodeFrame` (the screen's, then local contrast's base view), then
 * `encodeFullscreen`'s blur of the base and the output pass.
 */
export function startFrameLoop(
    { device, context, format, canvas }: GpuContext,
    host: OverlayHost,
    state: OverlayState,
    textures: ReturnType<typeof createTextures>,
    meshes: ReturnType<typeof createSceneMeshes>,
): () => void {
    const accumulate = accumulatePipeline(device, GROUP_TARGET);
    const composite = compositePipeline(device);
    const resolve = resolvePipeline(device);
    const output = outputPipeline(device, format);
    const blurs = blurPipelines(device);
    const uniform = (size: number) =>
        device.createBuffer({ size, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    /** `buffer`, or a larger one (doubling) when `records` records at the dynamic-offset stride do not fit. */
    const fit = (buffer: GPUBuffer, records: number): GPUBuffer => {
        if (records * RECORD_STRIDE_BYTES <= buffer.size) return buffer;
        buffer.destroy();
        return uniform(Math.max(records * RECORD_STRIDE_BYTES, 2 * buffer.size));
    };
    const displayBuffer = uniform(DISPLAY_BYTES);
    const contrastBuffer = uniform(LOCAL_CONTRAST_BYTES);
    const sampler = device.createSampler(LOCAL_CONTRAST_SAMPLER);
    const anchors = createAnchorPass(device, anchorPipeline(device), displayBuffer);
    // Per view, in frameViews order: its view row and frame group, and its targets.
    const viewBuffers = [uniform(VIEW_BYTES), uniform(VIEW_BYTES)];
    const frameGroups = viewBuffers.map((viewBuffer) =>
        device.createBindGroup({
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
    let outputGroup: GPUBindGroup | null = null;
    let layerBuffer = uniform(INITIAL_DRAW_CAPACITY * RECORD_STRIDE_BYTES);
    let groupBuffer = uniform(RECORD_STRIDE_BYTES);
    let drawn = '';

    /** View `k`'s targets at `size`, rebuilt (with what reads them) only when the size changed. */
    function resize(k: number, [width, height]: Vec2): void {
        const { display } = sized[k];
        if (display.width === width && display.height === height) return;
        const { members, sums, softnesses, luminance } = sized[k];
        [members, sums, softnesses, luminance, display].forEach((t) => t.destroy());
        sized[k] = sizedAt([width, height]);
        if (k === 1) {
            blur.forEach(({ target }) => target.destroy());
            blur = blurPasses(device, blurs, contrastBuffer, sized[1].display);
        }
        outputGroup = null;
    }

    function draw(): void {
        const view = host.readView();
        const signature = JSON.stringify(view);
        if (!state.dirty && signature === drawn) return;
        const [width, height] = devicePx(view);
        if (width === 0 || height === 0) return;
        if (canvas.width !== width || canvas.height !== height) {
            canvas.width = width;
            canvas.height = height;
            canvas.style.width = `${view.size[0]}px`;
            canvas.style.height = `${view.size[1]}px`;
        }
        const { display } = state;
        const contrast = display?.localContrast ?? LOCAL_CONTRAST_IDENTITY;
        const views = frameViews(view, contrast);
        views.forEach((v, k) => resize(k, devicePx(v)));
        outputGroup ??= device.createBindGroup({
            layout: output.getBindGroupLayout(0),
            entries: [
                { binding: 0, resource: { buffer: displayBuffer } },
                { binding: 1, resource: sized[0].display.createView() },
                { binding: 2, resource: { buffer: contrastBuffer } },
                { binding: 3, resource: blur[1].target.createView() },
                { binding: 4, resource: sampler },
            ],
        });

        // Both views share the centre and rotation (contrastFrame), so one basis and one anchor per mesh.
        const m = viewBasis(view.centre, view.rotationDeg);
        views.forEach((v, k) => device.queue.writeBuffer(viewBuffers[k], 0, packView(m, v)));
        device.queue.writeBuffer(
            contrastBuffer,
            0,
            packContrast(contrastFrame(view, contrast.radius)),
        );
        const plans = views.map((v): DrawPlan =>
            display
                ? planDraws(
                      state.scene,
                      v,
                      display.layers,
                      display.groupWeights.length,
                      textures.has,
                  )
                : { groups: [], luminance: [] },
        );
        // Records in pass order: per view, every group's draws, then the luminance draws.
        const counts = plans.map(
            ({ groups, luminance }) => groups.flat().length + luminance.length,
        );
        const sources = plans.flatMap(({ groups, luminance }) => [...groups.flat(), ...luminance]);
        const gpuMeshes = sources.map((source) => meshes.of(source));
        let anchor: FullscreenPass | null = null;
        if (display) {
            const packed = packDisplay(
                display,
                sources.map(({ id, coadd, chunk }, k) => ({
                    anchor: viewAnchor(m, gpuMeshes[k].anchor),
                    filter: coadd.filter,
                    fileSetName: coadd.ref.fileSetName,
                    histogram: coadd.manifest?.histogram ?? null,
                    previewSky: textures.previewSky(id),
                    level: chunk?.key.level ?? 0,
                })),
            );
            layerBuffer = fit(layerBuffer, sources.length);
            groupBuffer = fit(groupBuffer, display.groupWeights.length);
            device.queue.writeBuffer(displayBuffer, 0, packed.display);
            if (sources.length) device.queue.writeBuffer(layerBuffer, 0, packed.layers);
            if (packed.groups.length) device.queue.writeBuffer(groupBuffer, 0, packed.groups);
            anchor = anchors.passOver(packed.anchors);
        }

        const drawLayout = accumulate.getBindGroupLayout(1);
        const encoder = device.createCommandEncoder();
        plans.forEach(({ groups, luminance }, k) =>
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
                luminanceCount: luminance.length,
                sourceGroup: (r) => textures.bindGroup(sources[r].id, drawLayout, layerBuffer),
                sourceMesh: (r) => gpuMeshes[r],
            }),
        );
        const target = context.getCurrentTexture();
        const final: FullscreenPass = { pipeline: output, group: outputGroup, target };
        encodeFullscreen(encoder, views.length > 1 ? [...blur, final] : [final]);
        device.queue.submit([encoder.finish()]);
        state.dirty = false;
        drawn = signature;
    }

    let frame = 0;
    const tick = () => {
        frame = requestAnimationFrame(tick);
        draw();
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
}
