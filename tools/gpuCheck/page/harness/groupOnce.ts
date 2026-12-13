import {
    COMPOSITE_TARGET,
    FULLSCREEN_VERTICES,
    GROUP_RECORD_BYTES,
    GROUP_TARGET,
    LUMINANCE_TARGET,
    RECORD_STRIDE_BYTES,
    SOFTNESS_TARGET,
} from '../../../../packages/explorer/src/services/mosaicOverlay/mosaicOverlay.constants';
import {
    accumulatePipeline,
    compositePipeline,
} from '../../../../packages/explorer/src/services/mosaicOverlay/gpu/pipelines';
import { packDisplay } from '../../../../packages/explorer/src/services/mosaicOverlay/utils/packDisplay';
import type { MosaicDisplay } from '../../../../packages/explorer/src/@types/mosaic/MosaicDisplay';
import type { AccumulateMember } from '../../@types/AccumulateMember';
import type { CompositeTexel } from '../../@types/CompositeTexel';
import { CHECK_TARGET_PX, CHECK_TEXEL, READBACK_ROW_BYTES } from '../../gpuCheck.constants';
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
 * Runs in the page, as the frame loop draws a frame: each of `groups` (its members) summed into the real group target
 * by the accumulate shader, then composited by the real composite shader (group k's record at k · 256 B) into the
 * pair, cleared once; then `luminance` summed into a luminance target (cleared when empty). Returns the pair at
 * CHECK_TEXEL, and the pair and luminance target for a resolve.
 */
export async function groupOnce(
    device: GPUDevice,
    shown: MosaicDisplay,
    groups: AccumulateMember[][],
    luminance: AccumulateMember[] = [],
): Promise<CompositeTexel> {
    const sized = (format: GPUTextureFormat, usage: number) =>
        device.createTexture({
            size: [CHECK_TARGET_PX, CHECK_TARGET_PX],
            format,
            usage: GPUTextureUsage.RENDER_ATTACHMENT | usage,
        });
    const members = sized(GROUP_TARGET.format, GPUTextureUsage.TEXTURE_BINDING);
    const accumulate = accumulatePipeline(device, GROUP_TARGET);
    const pipeline = compositePipeline(device);
    const { display, groups: records } = packDisplay(shown, []);
    const pair = [COMPOSITE_TARGET, SOFTNESS_TARGET].map(({ format }) =>
        sized(format, GPUTextureUsage.COPY_SRC | GPUTextureUsage.TEXTURE_BINDING),
    );
    const frame = device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [
            {
                binding: 0,
                resource: { buffer: gpuBuffer(device, display, GPUBufferUsage.UNIFORM) },
            },
            { binding: 1, resource: members.createView() },
        ],
    });
    const record = device.createBindGroup({
        layout: pipeline.getBindGroupLayout(1),
        entries: [
            {
                binding: 0,
                resource: {
                    buffer: gpuBuffer(device, records, GPUBufferUsage.UNIFORM),
                    size: GROUP_RECORD_BYTES,
                },
            },
        ],
    });
    groups.forEach((group, g) => {
        accumulateOnce(device, accumulate, { display: shown, members: group }, members);
        const encoder = device.createCommandEncoder();
        const pass = encoder.beginRenderPass({
            colorAttachments: pair.map((texture) => ({
                view: texture.createView(),
                loadOp: g === 0 ? 'clear' : 'load',
                storeOp: 'store',
                clearValue: [0, 0, 0, 0],
            })),
        });
        pass.setPipeline(pipeline);
        pass.setBindGroup(0, frame);
        pass.setBindGroup(1, record, [g * RECORD_STRIDE_BYTES]);
        pass.draw(FULLSCREEN_VERTICES);
        pass.end();
        device.queue.submit([encoder.finish()]);
    });

    const lit = sized(LUMINANCE_TARGET.format, GPUTextureUsage.TEXTURE_BINDING);
    accumulateOnce(device, accumulate, { display: shown, members: luminance }, lit);

    const [tx, ty] = CHECK_TEXEL;
    const [sums, softnesses] = await Promise.all(pair.map((t) => readTexture(device, t)));
    const halves = new Uint16Array(sums, ty * READBACK_ROW_BYTES + tx * 8, 4);
    const softness = new Uint16Array(softnesses, ty * READBACK_ROW_BYTES + tx * 2, 1)[0];
    return {
        rgba: Array.from(halves, halfToFloat),
        softness: halfToFloat(softness),
        pair,
        luminance: lit,
    };
}
