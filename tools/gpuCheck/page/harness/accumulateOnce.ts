import { createTextures } from '../../../../packages/explorer/src/services/mosaicOverlay/gpu/textures';
import {
    LUMINANCE_TARGET,
    RECORD_STRIDE_BYTES,
} from '../../../../packages/explorer/src/services/mosaicOverlay/mosaicOverlay.constants';
import { packDisplay } from '../../../../packages/explorer/src/services/mosaicOverlay/utils/packDisplay';
import { CLIP_INSPECT_OFF } from '../../../../packages/explorer/src/utils/mosaic/histogram/histogram.constants';
import { packView } from '../../../../packages/explorer/src/services/mosaicOverlay/utils/packView';
import { fullWindow } from '../../../../packages/explorer/src/utils/display/frame/fullWindow';
import { viewBasis } from '../../../../packages/explorer/src/utils/sky/viewBasis';
import type { AccumulateCase } from '../../@types/AccumulateCase';
import { CHECK_OPACITY, CHECK_VIEW } from '../../gpuCheck.constants';
import { checkQuad } from './quad/checkQuad';
import { gpuBuffer } from './gpuBuffer';
import { uploadMember } from './uploadMember';

/**
 * Runs in the page: the real accumulate shader draws each member as one quad over `target` (CHECK_TARGET_PX square,
 * cleared first), its layer record at the dynamic-offset stride, as the frame renderer draws a group's sources. The
 * luminance output goes to a scratch texture no case reads.
 */
export function accumulateOnce(
    device: GPUDevice,
    pipeline: GPURenderPipeline,
    { display: shown, members }: AccumulateCase,
    target: GPUTexture,
): void {
    const view = packView(
        viewBasis(CHECK_VIEW.centre, CHECK_VIEW.rotationDeg),
        CHECK_VIEW,
        fullWindow(CHECK_VIEW),
    );
    const { display, layers } = packDisplay(
        shown,
        CHECK_OPACITY,
        CLIP_INSPECT_OFF,
        members.map((m) => m.draw),
    );
    const frame = device.createBindGroup({
        label: 'gpucheck-accumulate-frame-group',
        layout: pipeline.getBindGroupLayout(0),
        entries: [
            {
                binding: 0,
                resource: {
                    buffer: gpuBuffer(device, view, GPUBufferUsage.UNIFORM, 'gpucheck-view-row'),
                },
            },
            {
                binding: 1,
                resource: {
                    buffer: gpuBuffer(
                        device,
                        display,
                        GPUBufferUsage.UNIFORM,
                        'gpucheck-display-row',
                    ),
                },
            },
        ],
    });
    const records = gpuBuffer(device, layers, GPUBufferUsage.UNIFORM, 'gpucheck-layer-records');
    const encoder = device.createCommandEncoder();
    const luminance = device.createTexture({
        label: 'gpucheck-luminance-target',
        size: [target.width, target.height],
        format: LUMINANCE_TARGET.format,
        usage: GPUTextureUsage.RENDER_ATTACHMENT,
    });
    const pass = encoder.beginRenderPass({
        colorAttachments: [target, luminance].map((t) => ({
            view: t.createView(),
            loadOp: 'clear',
            storeOp: 'store',
            clearValue: [0, 0, 0, 0],
        })),
    });
    pass.setPipeline(pipeline);
    pass.setBindGroup(0, frame);
    const quad = checkQuad(device);
    pass.setVertexBuffer(0, quad.offsets);
    pass.setVertexBuffer(1, quad.uv);
    pass.setIndexBuffer(quad.indices, 'uint32');
    const textures = createTextures(device);
    members.forEach((member, k) => {
        const draw = textures.bindGroup(
            uploadMember(textures, member, k),
            pipeline.getBindGroupLayout(1),
            records,
        );
        pass.setBindGroup(1, draw, [k * RECORD_STRIDE_BYTES]);
        pass.drawIndexed(quad.indexCount);
    });
    pass.end();
    device.queue.submit([encoder.finish()]);
    luminance.destroy();
}
