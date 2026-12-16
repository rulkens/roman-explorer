import type { ChunkKey } from '@roman-explorer/data/@types/levels/ChunkKey';
import type { F16Chunk } from '@roman-explorer/data/@types/levels/F16Chunk';
import type { RenderFrame } from '../../@types/overlay/frame/RenderFrame';
import type { OverlayScene } from '../../@types/overlay/OverlayScene';
import { chunkId } from '../../utils/levels/chunkId';
import { createFrameRenderer } from './gpu/frameRenderer';
import { createHistogramReadback } from './gpu/histogramReadback';
import { createHistogramCount } from './gpu/passes/createHistogramCount';
import { histogramCountPipeline } from './gpu/pipelines';
import { sceneDraws } from './gpu/sceneDraws';
import { createSceneMeshes } from './gpu/sceneMeshes';
import { createTextures } from './gpu/textures';

/**
 * The mosaic renderer on `device`, canvas-free: its own chunk textures and meshes, and `render`, one frame of a
 * scene onto any target of `format`. Each caller makes its own, so the caches are never shared. `poll` recounts the
 * output histogram at the readback's cadence; a renderer nobody polls never pays for the count.
 */
export function createOverlayRenderer(device: GPUDevice, format: GPUTextureFormat) {
    const textures = createTextures(device);
    const meshes = createSceneMeshes(device);
    const frameRenderer = createFrameRenderer(device, format);
    const readback = createHistogramReadback(device);
    const count = createHistogramCount(
        device,
        histogramCountPipeline(device, frameRenderer.outputLayout),
        readback.bins,
    );

    return {
        uploadLevel: (chunk: F16Chunk) => textures.uploadLevel(chunk),
        evict(keys: ChunkKey[]): void {
            const ids = keys.map(chunkId);
            textures.evict(ids);
            meshes.evict(ids);
        },
        /** Keeps only the chunks whose fileSetName is in `owners`: the caches own a chunk by it. */
        retain(owners: Set<string>): void {
            textures.retain(owners);
            meshes.retain(owners);
        },
        render(scene: OverlayScene, frame: RenderFrame, target: GPUTexture): void {
            const encoder = device.createCommandEncoder({ label: 'overlay-frame' });
            frameRenderer.render(frame, sceneDraws(scene, textures, meshes), target, encoder);
            device.queue.submit([encoder.finish()]);
            readback.markDrawn();
        },
        poll: (now: number) => readback.poll(now, (e) => frameRenderer.encodeCount(e, count)),
        subscribe: readback.subscribe,
    };
}
