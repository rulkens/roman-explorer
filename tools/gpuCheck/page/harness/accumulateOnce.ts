import {
    LAYER_RECORD_BYTES,
    RECORD_STRIDE_BYTES,
} from '../../../../packages/explorer/src/services/mosaicOverlay/mosaicOverlay.constants';
import { packDisplay } from '../../../../packages/explorer/src/services/mosaicOverlay/utils/packDisplay';
import { packView } from '../../../../packages/explorer/src/services/mosaicOverlay/utils/packView';
import { viewBasis } from '../../../../packages/explorer/src/services/mosaicOverlay/utils/viewBasis';
import type { AccumulateCase } from '../../@types/AccumulateCase';
import { CHECK_VIEW } from '../../gpuCheck.constants';
import { checkQuad } from './checkQuad';
import { gpuBuffer } from './gpuBuffer';
import { memberTexture } from './memberTexture';

/**
 * Runs in the page: the real accumulate shader draws each member as one quad over `target` (CHECK_TARGET_PX square,
 * cleared first), its layer record at the dynamic-offset stride, as the frame loop draws a group's sources.
 */
export function accumulateOnce(
    device: GPUDevice,
    pipeline: GPURenderPipeline,
    { display: shown, members }: AccumulateCase,
    target: GPUTexture,
): void {
    const view = packView(viewBasis(CHECK_VIEW.centre, CHECK_VIEW.rotationDeg), CHECK_VIEW);
    const { display, layers } = packDisplay(
        shown,
        members.map((m) => m.draw),
    );
    const frame = device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [
            { binding: 0, resource: { buffer: gpuBuffer(device, view, GPUBufferUsage.UNIFORM) } },
            {
                binding: 1,
                resource: { buffer: gpuBuffer(device, display, GPUBufferUsage.UNIFORM) },
            },
        ],
    });
    const records = gpuBuffer(device, layers, GPUBufferUsage.UNIFORM);
    const encoder = device.createCommandEncoder();
    const pass = encoder.beginRenderPass({
        colorAttachments: [
            {
                view: target.createView(),
                loadOp: 'clear',
                storeOp: 'store',
                clearValue: [0, 0, 0, 0],
            },
        ],
    });
    pass.setPipeline(pipeline);
    pass.setBindGroup(0, frame);
    const quad = checkQuad(device);
    pass.setVertexBuffer(0, quad.offsets);
    pass.setVertexBuffer(1, quad.uv);
    pass.setIndexBuffer(quad.indices, 'uint32');
    members.forEach(({ values }, k) => {
        const draw = device.createBindGroup({
            layout: pipeline.getBindGroupLayout(1),
            entries: [
                { binding: 0, resource: { buffer: records, size: LAYER_RECORD_BYTES } },
                { binding: 1, resource: memberTexture(device, values).createView() },
            ],
        });
        pass.setBindGroup(1, draw, [k * RECORD_STRIDE_BYTES]);
        pass.drawIndexed(quad.indexCount);
    });
    pass.end();
    device.queue.submit([encoder.finish()]);
}
