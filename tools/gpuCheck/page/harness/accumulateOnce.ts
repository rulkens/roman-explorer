import { DEG } from '@roman-explorer/data/skycells.constants';
import {
    LAYER_RECORD_BYTES,
    RECORD_STRIDE_BYTES,
} from '../../../../packages/explorer/src/services/mosaicOverlay/mosaicOverlay.constants';
import { packDisplay } from '../../../../packages/explorer/src/services/mosaicOverlay/utils/packDisplay';
import { packView } from '../../../../packages/explorer/src/services/mosaicOverlay/utils/packView';
import { viewBasis } from '../../../../packages/explorer/src/services/mosaicOverlay/utils/viewBasis';
import type { AccumulateCase } from '../../@types/AccumulateCase';
import { CHECK_VIEW } from '../../gpuCheck.constants';
import { cornerOffsets } from './cornerOffsets';
import { gpuBuffer } from './gpuBuffer';

function r32float(device: GPUDevice, values: number[]): GPUTexture {
    const texture = device.createTexture({
        size: [2, 2],
        format: 'r32float',
        usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
    });
    device.queue.writeTexture({ texture }, new Float32Array(values), { bytesPerRow: 8 }, [2, 2]);
    return texture;
}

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
    pass.setVertexBuffer(
        0,
        gpuBuffer(device, cornerOffsets(CHECK_VIEW.fovDeg * DEG), GPUBufferUsage.VERTEX),
    );
    pass.setVertexBuffer(
        1,
        gpuBuffer(device, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), GPUBufferUsage.VERTEX),
    );
    pass.setIndexBuffer(
        gpuBuffer(device, new Uint32Array([0, 1, 2, 1, 3, 2]), GPUBufferUsage.INDEX),
        'uint32',
    );
    members.forEach(({ values }, k) => {
        const draw = device.createBindGroup({
            layout: pipeline.getBindGroupLayout(1),
            entries: [
                { binding: 0, resource: { buffer: records, size: LAYER_RECORD_BYTES } },
                { binding: 1, resource: r32float(device, values).createView() },
            ],
        });
        pass.setBindGroup(1, draw, [k * RECORD_STRIDE_BYTES]);
        pass.drawIndexed(6);
    });
    pass.end();
    device.queue.submit([encoder.finish()]);
}
