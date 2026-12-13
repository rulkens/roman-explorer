import {
    COMPOSITE_TARGET,
    FULLSCREEN_VERTICES,
    GROUP_RECORD_BYTES,
    GROUP_TARGET,
    SOFTNESS_TARGET,
} from '../../../packages/explorer/src/services/mosaicOverlay/mosaicOverlay.constants';
import {
    accumulatePipeline,
    compositePipeline,
} from '../../../packages/explorer/src/services/mosaicOverlay/gpu/pipelines';
import { packDisplay } from '../../../packages/explorer/src/services/mosaicOverlay/utils/packDisplay';
import type { AccumulateCase } from '../@types/AccumulateCase';
import type { CompositeTexel } from '../@types/CompositeTexel';
import { CHECK_TARGET_PX, CHECK_TEXEL, READBACK_ROW_BYTES } from '../gpuCheck.constants';
import { accumulateOnce } from './accumulateOnce';
import { gpuBuffer } from './gpuBuffer';
import { readTexture } from './readTexture';

/** IEEE half-float bits to a number (normals and subnormals; the checks write neither Infinity nor NaN). */
function halfToFloat(bits: number): number {
    const exponent = (bits >> 10) & 0x1f;
    const magnitude = exponent
        ? 2 ** (exponent - 15) * (1 + (bits & 0x3ff) / 1024)
        : 2 ** -14 * ((bits & 0x3ff) / 1024);
    return bits & 0x8000 ? -magnitude : magnitude;
}

/**
 * Runs in the page: the members summed into the real group target by the accumulate shader, then the real composite
 * of group 0 into the cleared pair, as the frame loop draws one group. Returns the pair at CHECK_TEXEL.
 */
export async function groupOnce(device: GPUDevice, check: AccumulateCase): Promise<CompositeTexel> {
    const sized = (format: GPUTextureFormat, usage: number) =>
        device.createTexture({
            size: [CHECK_TARGET_PX, CHECK_TARGET_PX],
            format,
            usage: GPUTextureUsage.RENDER_ATTACHMENT | usage,
        });
    const members = sized(GROUP_TARGET.format, GPUTextureUsage.TEXTURE_BINDING);
    accumulateOnce(device, accumulatePipeline(device, GROUP_TARGET), check, members);

    const pipeline = compositePipeline(device);
    const { display, groups } = packDisplay(check.display, []);
    const pair = [COMPOSITE_TARGET, SOFTNESS_TARGET].map(({ format }) =>
        sized(format, GPUTextureUsage.COPY_SRC),
    );
    const encoder = device.createCommandEncoder();
    const pass = encoder.beginRenderPass({
        colorAttachments: pair.map((texture) => ({
            view: texture.createView(),
            loadOp: 'clear',
            storeOp: 'store',
            clearValue: [0, 0, 0, 0],
        })),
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
                { binding: 1, resource: members.createView() },
            ],
        }),
    );
    const record = gpuBuffer(device, groups, GPUBufferUsage.UNIFORM);
    pass.setBindGroup(
        1,
        device.createBindGroup({
            layout: pipeline.getBindGroupLayout(1),
            entries: [{ binding: 0, resource: { buffer: record, size: GROUP_RECORD_BYTES } }],
        }),
        [0],
    );
    pass.draw(FULLSCREEN_VERTICES);
    pass.end();
    device.queue.submit([encoder.finish()]);

    const [tx, ty] = CHECK_TEXEL;
    const [sums, softnesses] = await Promise.all(pair.map((t) => readTexture(device, t)));
    const halves = new Uint16Array(sums, ty * READBACK_ROW_BYTES + tx * 8, 4);
    const softness = new Uint16Array(softnesses, ty * READBACK_ROW_BYTES + tx * 2, 1)[0];
    return { rgba: Array.from(halves, halfToFloat), softness: halfToFloat(softness) };
}
