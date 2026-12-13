import type { GpuContext } from '../../../@types/overlay/GpuContext';
import type { OverlayHost } from '../../../@types/overlay/OverlayHost';
import type { OverlayView } from '../../../@types/overlay/OverlayView';
import type { DrawPlan } from '../@types/DrawPlan';
import type { OverlayState } from '../@types/OverlayState';
import {
    COMPOSITE_TARGET,
    DISPLAY_BYTES,
    FULLSCREEN_VERTICES,
    GROUP_RECORD_BYTES,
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
import { accumulatePipeline, compositePipeline, resolvePipeline } from './pipelines';
import type { createSceneMeshes } from './sceneMeshes';
import type { createTextures } from './textures';

/**
 * A requestAnimationFrame loop that reads `host.readView()` and redraws only when the view moved or `state.dirty`.
 * Started after Aladin's own loop (the overlay is created after `A.aladin()`), so it runs after Aladin's frame
 * and never lags it (ADR 0001). Returns `stop`. A frame clears the composite pair, then per colour group with draws
 * sums its sources into the group target and composites that into the pair, sums the luminance filter's sources into
 * the luminance target (cleared even when it has none), and the resolve draws the pair and that target.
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
    const resolve = resolvePipeline(device, format);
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
    let targets: GPUTexture[] = [];
    let compositeGroup: GPUBindGroup | null = null;
    let resolveGroup: GPUBindGroup | null = null;
    let drawn = '';

    function resize(width: number, height: number, { size }: OverlayView): void {
        canvas.width = width;
        canvas.height = height;
        canvas.style.width = `${size[0]}px`;
        canvas.style.height = `${size[1]}px`;
        targets.forEach((texture) => texture.destroy());
        targets = [GROUP_TARGET, COMPOSITE_TARGET, SOFTNESS_TARGET, LUMINANCE_TARGET].map(
            ({ format }) =>
                device.createTexture({
                    size: [width, height],
                    format,
                    usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
                }),
        );
        const [members, sums, softnesses, luminance] = targets;
        compositeGroup = device.createBindGroup({
            layout: composite.getBindGroupLayout(0),
            entries: [
                { binding: 0, resource: { buffer: displayBuffer } },
                { binding: 1, resource: members.createView() },
            ],
        });
        resolveGroup = device.createBindGroup({
            layout: resolve.getBindGroupLayout(0),
            entries: [
                { binding: 0, resource: { buffer: displayBuffer } },
                { binding: 1, resource: sums.createView() },
                { binding: 2, resource: softnesses.createView() },
                { binding: 3, resource: luminance.createView() },
            ],
        });
    }

    const attach = (texture: GPUTexture, loadOp: GPULoadOp): GPURenderPassColorAttachment => ({
        view: texture.createView(),
        loadOp,
        storeOp: 'store',
        clearValue: [0, 0, 0, 0],
    });

    function draw(): void {
        const view = host.readView();
        const signature = JSON.stringify(view);
        if (!state.dirty && signature === drawn) return;
        const width = Math.round(view.size[0] * view.dpr);
        const height = Math.round(view.size[1] * view.dpr);
        if (width === 0 || height === 0) return;
        if (!targets.length || canvas.width !== width || canvas.height !== height)
            resize(width, height, view);

        const m = viewBasis(view.centre, view.rotationDeg);
        device.queue.writeBuffer(viewBuffer, 0, packView(m, view));
        const { display } = state;
        const { groups, luminance: lit }: DrawPlan = display
            ? planDraws(state.scene, view, display.layers, textures.has)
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

        const [members, sums, softnesses, luminance] = targets;
        const encoder = device.createCommandEncoder();
        // With nothing drawn every summed alpha stays 0, and the resolve writes transparent there.
        encoder
            .beginRenderPass({
                colorAttachments: [sums, softnesses].map((t) => attach(t, 'clear')),
            })
            .end();
        const drawLayout = accumulate.getBindGroupLayout(1);
        const record = device.createBindGroup({
            layout: composite.getBindGroupLayout(1),
            entries: [{ binding: 0, resource: { buffer: groupBuffer, size: GROUP_RECORD_BYTES } }],
        });
        let k = 0;
        /** Sums the next `count` sources (records in plan order) into `target`, cleared first. */
        const sumInto = (target: GPUTexture, count: number) => {
            const sum = encoder.beginRenderPass({ colorAttachments: [attach(target, 'clear')] });
            sum.setPipeline(accumulate);
            sum.setBindGroup(0, frameGroup);
            for (const end = k + count; k < end; k++) {
                const mesh = gpuMeshes[k];
                sum.setBindGroup(1, textures.bindGroup(sources[k].id, drawLayout, layerBuffer), [
                    k * RECORD_STRIDE_BYTES,
                ]);
                sum.setVertexBuffer(0, mesh.offsets);
                sum.setVertexBuffer(1, mesh.uv);
                sum.setIndexBuffer(mesh.indices, 'uint32');
                sum.drawIndexed(mesh.indexCount);
            }
            sum.end();
        };
        groups.forEach((group, g) => {
            if (!group.length) return;
            sumInto(members, group.length);
            const mix = encoder.beginRenderPass({
                colorAttachments: [sums, softnesses].map((t) => attach(t, 'load')),
            });
            mix.setPipeline(composite);
            mix.setBindGroup(0, compositeGroup);
            mix.setBindGroup(1, record, [g * RECORD_STRIDE_BYTES]);
            mix.draw(FULLSCREEN_VERTICES);
            mix.end();
        });
        sumInto(luminance, lit.length);
        const out = encoder.beginRenderPass({
            colorAttachments: [attach(context.getCurrentTexture(), 'clear')],
        });
        out.setPipeline(resolve);
        out.setBindGroup(0, resolveGroup);
        out.draw(FULLSCREEN_VERTICES);
        out.end();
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
