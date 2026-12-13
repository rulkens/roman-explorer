import type { GpuContext } from '../../../@types/overlay/GpuContext';
import type { OverlayHost } from '../../../@types/overlay/OverlayHost';
import type { OverlayView } from '../../../@types/overlay/OverlayView';
import type { DrawPlan } from '../@types/DrawPlan';
import type { OverlayState } from '../@types/OverlayState';
import type { SizedTargets } from '../@types/SizedTargets';
import {
    COMPOSITE_TARGET,
    DISPLAY_BYTES,
    DISPLAY_TARGET,
    GROUP_TARGET,
    INITIAL_DRAW_CAPACITY,
    LUMINANCE_TARGET,
    RECORD_STRIDE_BYTES,
    SOFTNESS_TARGET,
    VIEW_BYTES,
} from '../mosaicOverlay.constants';
import { packDisplay } from '../utils/packDisplay';
import { packView } from '../utils/packView';
import { planDraws } from '../utils/planDraws';
import { viewAnchor } from '../utils/viewAnchor';
import { viewBasis } from '../utils/viewBasis';
import { encodeFrame } from './encodeFrame';
import { encodeOutput } from './encodeOutput';
import {
    accumulatePipeline,
    compositePipeline,
    outputPipeline,
    resolvePipeline,
} from './pipelines';
import type { createSceneMeshes } from './sceneMeshes';
import type { createTextures } from './textures';

/**
 * A requestAnimationFrame loop that reads `host.readView()` and redraws only when the view moved or `state.dirty`.
 * Started after Aladin's own loop (the overlay is created after `A.aladin()`), so it runs after Aladin's frame
 * and never lags it (ADR 0001). Returns `stop`. It owns the targets and buffers (resized and grown here); the passes
 * a frame encodes are `encodeFrame`'s, then `encodeOutput`'s.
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
    const uniform = (size: number) =>
        device.createBuffer({ size, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    /** `buffer`, or a larger one (doubling) when `records` records at the dynamic-offset stride do not fit. */
    const fit = (buffer: GPUBuffer, records: number): GPUBuffer => {
        if (records * RECORD_STRIDE_BYTES <= buffer.size) return buffer;
        buffer.destroy();
        return uniform(Math.max(records * RECORD_STRIDE_BYTES, 2 * buffer.size));
    };
    const viewBuffer = uniform(VIEW_BYTES);
    const displayBuffer = uniform(DISPLAY_BYTES);
    const frameGroup = device.createBindGroup({
        layout: accumulate.getBindGroupLayout(0),
        entries: [
            { binding: 0, resource: { buffer: viewBuffer } },
            { binding: 1, resource: { buffer: displayBuffer } },
        ],
    });
    let layerBuffer = uniform(INITIAL_DRAW_CAPACITY * RECORD_STRIDE_BYTES);
    let groupBuffer = uniform(RECORD_STRIDE_BYTES);
    let sized: SizedTargets | null = null;
    let drawn = '';

    function resize(width: number, height: number, { size }: OverlayView): SizedTargets {
        canvas.width = width;
        canvas.height = height;
        canvas.style.width = `${size[0]}px`;
        canvas.style.height = `${size[1]}px`;
        if (sized)
            [sized.members, sized.sums, sized.softnesses, sized.luminance, sized.display].forEach(
                (t) => t.destroy(),
            );
        const [members, sums, softnesses, luminance, displayTarget] = [
            GROUP_TARGET,
            COMPOSITE_TARGET,
            SOFTNESS_TARGET,
            LUMINANCE_TARGET,
            DISPLAY_TARGET,
        ].map(({ format }) =>
            device.createTexture({
                size: [width, height],
                format,
                usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
            }),
        );
        const compositeGroup = device.createBindGroup({
            layout: composite.getBindGroupLayout(0),
            entries: [
                { binding: 0, resource: { buffer: displayBuffer } },
                { binding: 1, resource: members.createView() },
            ],
        });
        const resolveGroup = device.createBindGroup({
            layout: resolve.getBindGroupLayout(0),
            entries: [
                { binding: 0, resource: { buffer: displayBuffer } },
                { binding: 1, resource: sums.createView() },
                { binding: 2, resource: softnesses.createView() },
                { binding: 3, resource: luminance.createView() },
            ],
        });
        const outputGroup = device.createBindGroup({
            layout: output.getBindGroupLayout(0),
            entries: [
                { binding: 0, resource: { buffer: displayBuffer } },
                { binding: 1, resource: displayTarget.createView() },
            ],
        });
        return {
            members,
            sums,
            softnesses,
            luminance,
            display: displayTarget,
            compositeGroup,
            resolveGroup,
            outputGroup,
        };
    }

    function draw(): void {
        const view = host.readView();
        const signature = JSON.stringify(view);
        if (!state.dirty && signature === drawn) return;
        const width = Math.round(view.size[0] * view.dpr);
        const height = Math.round(view.size[1] * view.dpr);
        if (width === 0 || height === 0) return;
        if (!sized || canvas.width !== width || canvas.height !== height)
            sized = resize(width, height, view);

        const m = viewBasis(view.centre, view.rotationDeg);
        device.queue.writeBuffer(viewBuffer, 0, packView(m, view));
        const { display } = state;
        const { groups, luminance: lit }: DrawPlan = display
            ? planDraws(
                  state.scene,
                  view,
                  display.layers,
                  display.groupWeights.length,
                  textures.has,
              )
            : { groups: [], luminance: [] };
        // Records in pass order: every group's draws, then the luminance draws.
        const sources = [...groups.flat(), ...lit];
        const gpuMeshes = sources.map((source) => meshes.of(source));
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
        }

        const drawLayout = accumulate.getBindGroupLayout(1);
        const { outputGroup, ...targets } = sized;
        const encoder = device.createCommandEncoder();
        encodeFrame(device, encoder, {
            accumulate,
            composite,
            resolve,
            ...targets,
            frameGroup,
            groupBuffer,
            groupCounts: groups.map((group) => group.length),
            luminanceCount: lit.length,
            sourceGroup: (k) => textures.bindGroup(sources[k].id, drawLayout, layerBuffer),
            sourceMesh: (k) => gpuMeshes[k],
        });
        encodeOutput(encoder, {
            output,
            group: outputGroup,
            target: context.getCurrentTexture(),
        });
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
