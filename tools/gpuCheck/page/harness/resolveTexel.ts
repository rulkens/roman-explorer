import { createAnchorPass } from '../../../../packages/explorer/src/services/mosaicOverlay/gpu/createAnchorPass';
import {
    COMPOSITE_TARGET,
    DISPLAY_TARGET,
    FULLSCREEN_VERTICES,
    LUMINANCE_TARGET,
    SOFTNESS_TARGET,
} from '../../../../packages/explorer/src/services/mosaicOverlay/mosaicOverlay.constants';
import { packDisplay } from '../../../../packages/explorer/src/services/mosaicOverlay/utils/packDisplay';
import type { CheckPipelines } from '../../@types/CheckPipelines';
import type { ResolveCase } from '../../@types/ResolveCase';
import { CHECK_TARGET_PX } from '../../gpuCheck.constants';
import { clearedTexture } from './clearedTexture';
import { gpuBuffer } from './gpuBuffer';
import { outputOnto } from './outputOnto';
import { readTexture } from './readTexture';

/**
 * Runs in the page: the real resolve over a composite pair a clear writes (every texel `summed` and `softness`, no
 * luminance sample), then the output pass onto a `format` target (`pipelines.output`'s); its bytes from readTexture.
 */
export async function resolveTexel(
    device: GPUDevice,
    { resolve, output, anchor }: CheckPipelines,
    { summed, softness, display: shown }: Pick<ResolveCase, 'summed' | 'softness' | 'display'>,
    format: GPUTextureFormat,
): Promise<ArrayBuffer> {
    const encoder = device.createCommandEncoder();
    const sums = clearedTexture(encoder, device, COMPOSITE_TARGET.format, summed);
    const soft = clearedTexture(encoder, device, SOFTNESS_TARGET.format, {
        r: softness,
        g: 0,
        b: 0,
        a: 0,
    });
    // No luminance sample (g 0): the colour stands alone.
    const lum = clearedTexture(encoder, device, LUMINANCE_TARGET.format, {
        r: 0,
        g: 0,
        b: 0,
        a: 0,
    });
    const sized = (texelFormat: GPUTextureFormat, usage: number) =>
        device.createTexture({
            size: [CHECK_TARGET_PX, CHECK_TARGET_PX],
            format: texelFormat,
            usage: GPUTextureUsage.RENDER_ATTACHMENT | usage,
        });
    const resolved = sized(DISPLAY_TARGET.format, GPUTextureUsage.TEXTURE_BINDING);
    const target = sized(format, GPUTextureUsage.COPY_SRC);
    const displayRow = gpuBuffer(device, packDisplay(shown, []).display, GPUBufferUsage.UNIFORM);
    const pass = encoder.beginRenderPass({
        colorAttachments: [{ view: resolved.createView(), loadOp: 'clear', storeOp: 'store' }],
    });
    pass.setPipeline(resolve);
    pass.setBindGroup(
        0,
        device.createBindGroup({
            layout: resolve.getBindGroupLayout(0),
            entries: [
                { binding: 0, resource: { buffer: displayRow } },
                { binding: 1, resource: sums.createView() },
                { binding: 2, resource: soft.createView() },
                { binding: 3, resource: lum.createView() },
                // Never drawn: these cases draw no balance, and balanceOn 0 leaves it unread.
                {
                    binding: 4,
                    resource: createAnchorPass(device, anchor, displayRow).target.createView(),
                },
            ],
        }),
    );
    pass.draw(FULLSCREEN_VERTICES);
    pass.end();
    outputOnto(device, encoder, output, displayRow, resolved, target);
    device.queue.submit([encoder.finish()]);
    return readTexture(device, target);
}
