import {
    COMPOSITE_TARGET,
    FULLSCREEN_VERTICES,
    LUMINANCE_TARGET,
    SOFTNESS_TARGET,
} from '../../../../packages/explorer/src/services/mosaicOverlay/mosaicOverlay.constants';
import { packDisplay } from '../../../../packages/explorer/src/services/mosaicOverlay/utils/packDisplay';
import type { ResolveCase } from '../../@types/ResolveCase';
import { READBACK_ROW_BYTES } from '../../gpuCheck.constants';
import { clearedTexture } from './clearedTexture';
import { gpuBuffer } from './gpuBuffer';

/** Runs in the page: the real resolve shader over one texel of each composite target, onto a 1x1 rgba8unorm
 * target; returns its four bytes. */
export async function resolveOnce(
    device: GPUDevice,
    pipeline: GPURenderPipeline,
    { summed, softness, display: shown }: ResolveCase,
): Promise<number[]> {
    const encoder = device.createCommandEncoder();
    const sums = clearedTexture(encoder, device, COMPOSITE_TARGET.format, summed);
    const soft = clearedTexture(encoder, device, SOFTNESS_TARGET.format, {
        r: softness,
        g: 0,
        b: 0,
        a: 0,
    });
    // No luminance sample (g 0): the resolve keeps the colour.
    const lum = clearedTexture(encoder, device, LUMINANCE_TARGET.format, {
        r: 0,
        g: 0,
        b: 0,
        a: 0,
    });
    const target = device.createTexture({
        size: [1, 1],
        format: 'rgba8unorm',
        usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
    });
    const { display } = packDisplay(shown, []);
    const frame = device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [
            {
                binding: 0,
                resource: { buffer: gpuBuffer(device, display, GPUBufferUsage.UNIFORM) },
            },
            { binding: 1, resource: sums.createView() },
            { binding: 2, resource: soft.createView() },
            { binding: 3, resource: lum.createView() },
        ],
    });
    const readback = device.createBuffer({
        size: READBACK_ROW_BYTES,
        usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST,
    });
    const pass = encoder.beginRenderPass({
        colorAttachments: [{ view: target.createView(), loadOp: 'clear', storeOp: 'store' }],
    });
    pass.setPipeline(pipeline);
    pass.setBindGroup(0, frame);
    pass.draw(FULLSCREEN_VERTICES);
    pass.end();
    encoder.copyTextureToBuffer(
        { texture: target },
        { buffer: readback, bytesPerRow: READBACK_ROW_BYTES },
        [1, 1],
    );
    device.queue.submit([encoder.finish()]);
    await readback.mapAsync(GPUMapMode.READ);
    const bytes = Array.from(new Uint8Array(readback.getMappedRange(), 0, 4));
    readback.unmap();
    return bytes;
}
