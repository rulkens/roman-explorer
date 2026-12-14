import type { BlurTarget } from '../@types/BlurTarget';
import type { FullscreenPass } from '../@types/FullscreenPass';

/**
 * A blur's two passes (`blurPipelines`, across then down), each into a fresh `target`-sized texture; the down pass's
 * is the one its reader samples. Across binds the frame row at 0, then `sources` from 1 in order; down binds the row
 * and across's target.
 */
export function blurPasses(
    device: GPUDevice,
    [across, down]: GPURenderPipeline[],
    frameBuffer: GPUBuffer,
    sources: GPUBindingResource[],
    target: BlurTarget,
): FullscreenPass[] {
    const pass = (pipeline: GPURenderPipeline, from: GPUBindingResource[]): FullscreenPass => ({
        pipeline,
        group: device.createBindGroup({
            layout: pipeline.getBindGroupLayout(0),
            entries: [{ buffer: frameBuffer }, ...from].map((resource, binding) => ({
                binding,
                resource,
            })),
        }),
        target: device.createTexture({
            size: target.size,
            format: target.format,
            usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
        }),
    });
    const first = pass(across, sources);
    return [first, pass(down, [first.target.createView()])];
}
