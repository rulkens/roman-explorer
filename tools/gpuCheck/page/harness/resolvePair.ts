import { resolvePipeline } from '../../../../packages/explorer/src/services/mosaicOverlay/gpu/pipelines';
import { FULLSCREEN_VERTICES } from '../../../../packages/explorer/src/services/mosaicOverlay/mosaicOverlay.constants';
import { packDisplay } from '../../../../packages/explorer/src/services/mosaicOverlay/utils/packDisplay';
import type { MosaicDisplay } from '../../../../packages/explorer/src/@types/mosaic/MosaicDisplay';
import type { CompositeTexel } from '../../@types/CompositeTexel';
import { CHECK_TARGET_PX, CHECK_TEXEL, READBACK_ROW_BYTES } from '../../gpuCheck.constants';
import { gpuBuffer } from './gpuBuffer';
import { readTexture } from './readTexture';

/** Runs in the page: the real resolve over the pair and luminance target into an rgba32float target; its rgb at CHECK_TEXEL. */
export async function resolvePair(
    device: GPUDevice,
    shown: MosaicDisplay,
    { pair, luminance }: Pick<CompositeTexel, 'pair' | 'luminance'>,
): Promise<number[]> {
    const pipeline = resolvePipeline(device, 'rgba32float');
    const target = device.createTexture({
        size: [CHECK_TARGET_PX, CHECK_TARGET_PX],
        format: 'rgba32float',
        usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
    });
    const { display } = packDisplay(shown, []);
    const encoder = device.createCommandEncoder();
    const pass = encoder.beginRenderPass({
        colorAttachments: [{ view: target.createView(), loadOp: 'clear', storeOp: 'store' }],
    });
    pass.setPipeline(pipeline);
    pass.setBindGroup(
        0,
        device.createBindGroup({
            layout: pipeline.getBindGroupLayout(0),
            entries: [
                {
                    binding: 0,
                    resource: { buffer: gpuBuffer(device, display, GPUBufferUsage.UNIFORM) },
                },
                { binding: 1, resource: pair[0].createView() },
                { binding: 2, resource: pair[1].createView() },
                { binding: 3, resource: luminance.createView() },
            ],
        }),
    );
    pass.draw(FULLSCREEN_VERTICES);
    pass.end();
    device.queue.submit([encoder.finish()]);
    const [tx, ty] = CHECK_TEXEL;
    const rows = new Float32Array(await readTexture(device, target));
    const at = (ty * READBACK_ROW_BYTES) / 4 + tx * 4;
    return Array.from(rows.subarray(at, at + 3));
}
