import type { FullscreenPass } from '../@types/FullscreenPass';
import { LOCAL_CONTRAST_TARGET } from '../mosaicOverlay.constants';

/**
 * The base view's two blur passes over its `display` target, at its size: across into one target, down into the
 * next, whose texture the output pass samples. Pipelines: `blurPipelines`.
 */
export function blurPasses(
    device: GPUDevice,
    [across, down]: GPURenderPipeline[],
    contrastBuffer: GPUBuffer,
    display: GPUTexture,
): FullscreenPass[] {
    const pass = (pipeline: GPURenderPipeline, source: GPUTexture): FullscreenPass => ({
        pipeline,
        group: device.createBindGroup({
            layout: pipeline.getBindGroupLayout(0),
            entries: [
                { binding: 0, resource: { buffer: contrastBuffer } },
                { binding: 1, resource: source.createView() },
            ],
        }),
        target: device.createTexture({
            size: [display.width, display.height],
            format: LOCAL_CONTRAST_TARGET.format,
            usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
        }),
    });
    const first = pass(across, display);
    return [first, pass(down, first.target)];
}
