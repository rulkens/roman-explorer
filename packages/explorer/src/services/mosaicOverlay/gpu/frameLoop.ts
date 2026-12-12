import type { GpuContext } from '../../../@types/overlay/GpuContext';
import type { OverlayHost } from '../../../@types/overlay/OverlayHost';
import type { OverlayView } from '../../../@types/overlay/OverlayView';
import type { OverlayState } from '../@types/OverlayState';
import {
    ACCUMULATE_TARGET,
    DISPLAY_BYTES,
    INITIAL_DRAW_CAPACITY,
    LAYER_STRIDE_BYTES,
    PREVIEW_CORE_RECT,
    RESOLVE_VERTICES,
    SOFTNESS_TARGET,
    VIEW_BYTES,
} from '../mosaicOverlay.constants';
import { coreRect } from '../../../utils/levels/coreRect';
import { packDisplay } from '../utils/packDisplay';
import { packView } from '../utils/packView';
import { planDraws } from '../utils/planDraws';
import { viewAnchor } from '../utils/viewAnchor';
import { viewBasis } from '../utils/viewBasis';
import { accumulatePipeline, resolvePipeline } from './pipelines';
import type { createSceneMeshes } from './sceneMeshes';
import type { createTextures } from './textures';

/**
 * A requestAnimationFrame loop that reads `host.readView()` and redraws only when the view moved or `state.dirty`.
 * Started after Aladin's own loop (the overlay is created after `A.aladin()`), so it runs after Aladin's frame
 * and never lags it (ADR 0001). Returns `stop`.
 */
export function startFrameLoop(
    { device, context, format, canvas }: GpuContext,
    host: OverlayHost,
    state: OverlayState,
    textures: ReturnType<typeof createTextures>,
    meshes: ReturnType<typeof createSceneMeshes>,
): () => void {
    const accumulate = accumulatePipeline(device, ACCUMULATE_TARGET);
    const resolve = resolvePipeline(device, format);
    const uniform = (size: number) =>
        device.createBuffer({ size, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    const viewBuffer = uniform(VIEW_BYTES);
    const displayBuffer = uniform(DISPLAY_BYTES);
    const frameGroup = device.createBindGroup({
        layout: accumulate.getBindGroupLayout(0),
        entries: [
            { binding: 0, resource: { buffer: viewBuffer } },
            { binding: 1, resource: { buffer: displayBuffer } },
        ],
    });
    let capacity = INITIAL_DRAW_CAPACITY;
    let layerBuffer = uniform(capacity * LAYER_STRIDE_BYTES);
    let target: GPUTexture | null = null;
    let softnesses: GPUTexture | null = null;
    let resolveGroup: GPUBindGroup | null = null;
    let drawn = '';

    function resize(width: number, height: number, { size }: OverlayView): void {
        canvas.width = width;
        canvas.height = height;
        canvas.style.width = `${size[0]}px`;
        canvas.style.height = `${size[1]}px`;
        const sized = (format: GPUTextureFormat) =>
            device.createTexture({
                size: [width, height],
                format,
                usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
            });
        target?.destroy();
        softnesses?.destroy();
        target = sized(ACCUMULATE_TARGET.format);
        softnesses = sized(SOFTNESS_TARGET.format);
        resolveGroup = device.createBindGroup({
            layout: resolve.getBindGroupLayout(0),
            entries: [
                { binding: 0, resource: { buffer: displayBuffer } },
                { binding: 1, resource: target.createView() },
                { binding: 2, resource: softnesses.createView() },
            ],
        });
    }

    function ensureCapacity(draws: number): void {
        if (draws <= capacity) return;
        capacity = Math.max(draws, 2 * capacity);
        layerBuffer.destroy();
        layerBuffer = uniform(capacity * LAYER_STRIDE_BYTES);
    }

    function draw(): void {
        const view = host.readView();
        const signature = JSON.stringify(view);
        if (!state.dirty && signature === drawn) return;
        const width = Math.round(view.size[0] * view.dpr);
        const height = Math.round(view.size[1] * view.dpr);
        if (width === 0 || height === 0) return;
        if (!target || canvas.width !== width || canvas.height !== height)
            resize(width, height, view);

        const m = viewBasis(view.centre, view.rotationDeg);
        device.queue.writeBuffer(viewBuffer, 0, packView(m, view));
        const { display } = state;
        const sources = display ? planDraws(state.scene, view, display.layers, textures.has) : [];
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
                    coreRect: chunk
                        ? coreRect(chunk.key, chunk.manifest.corePx, chunk.manifest.chunkPx)
                        : PREVIEW_CORE_RECT,
                })),
            );
            ensureCapacity(sources.length);
            device.queue.writeBuffer(displayBuffer, 0, packed.display);
            if (sources.length) device.queue.writeBuffer(layerBuffer, 0, packed.layers);
        }

        const encoder = device.createCommandEncoder();
        const sum = encoder.beginRenderPass({
            colorAttachments: [target!, softnesses!].map((texture) => ({
                view: texture.createView(),
                loadOp: 'clear',
                storeOp: 'store',
                clearValue: [0, 0, 0, 0],
            })),
        });
        sum.setPipeline(accumulate);
        sum.setBindGroup(0, frameGroup);
        const drawLayout = accumulate.getBindGroupLayout(1);
        sources.forEach((source, k) => {
            const mesh = gpuMeshes[k];
            sum.setBindGroup(1, textures.bindGroup(source, drawLayout, layerBuffer), [
                k * LAYER_STRIDE_BYTES,
            ]);
            sum.setVertexBuffer(0, mesh.offsets);
            sum.setVertexBuffer(1, mesh.uv);
            sum.setIndexBuffer(mesh.indices, 'uint32');
            sum.drawIndexed(mesh.indexCount);
        });
        sum.end();
        // With nothing drawn every summed alpha is 0, and the resolve writes transparent there.
        const out = encoder.beginRenderPass({
            colorAttachments: [
                {
                    view: context.getCurrentTexture().createView(),
                    loadOp: 'clear',
                    storeOp: 'store',
                    clearValue: [0, 0, 0, 0],
                },
            ],
        });
        out.setPipeline(resolve);
        out.setBindGroup(0, resolveGroup);
        out.draw(RESOLVE_VERTICES);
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
