import type { FramePasses } from '../@types/FramePasses';
import type { FullscreenPass } from '../@types/FullscreenPass';
import {
    FULLSCREEN_VERTICES,
    GROUP_RECORD_BYTES,
    RECORD_STRIDE_BYTES,
} from '../mosaicOverlay.constants';

const attach = (texture: GPUTexture, loadOp: GPULoadOp): GPURenderPassColorAttachment => ({
    view: texture.createView(),
    loadOp,
    storeOp: 'store',
    clearValue: [0, 0, 0, 0],
});

/**
 * A frame's pass sequence, shared by the frame loop and gpu-check so the check proves this order, not a copy of it.
 * The anchor pass when balance is on; clears the composite pair; per colour group with sources, sums them into the
 * group target and composites that into the pair (the group's record at g · RECORD_STRIDE_BYTES); sums the luminance
 * sources into their target (cleared even when there are none); the resolve draws the pair, that target and the
 * anchors into `display`. With nothing drawn every summed
 * alpha stays 0, and the resolve writes coverage 0 there. `encodeOutput` follows it.
 */
export function encodeFrame(
    device: GPUDevice,
    encoder: GPUCommandEncoder,
    frame: FramePasses,
): void {
    const { accumulate, composite, resolve, sums, softnesses } = frame;
    /** One fullscreen draw into `target`, cleared first. */
    const fill = ({ pipeline, group, target }: FullscreenPass) => {
        const pass = encoder.beginRenderPass({ colorAttachments: [attach(target, 'clear')] });
        pass.setPipeline(pipeline);
        pass.setBindGroup(0, group);
        pass.draw(FULLSCREEN_VERTICES);
        pass.end();
    };
    if (frame.anchor) fill(frame.anchor);
    encoder
        .beginRenderPass({ colorAttachments: [sums, softnesses].map((t) => attach(t, 'clear')) })
        .end();
    const record = device.createBindGroup({
        layout: composite.getBindGroupLayout(1),
        entries: [
            { binding: 0, resource: { buffer: frame.groupBuffer, size: GROUP_RECORD_BYTES } },
        ],
    });
    let k = frame.firstRecord;
    /** Sums the next `count` sources into `target`, cleared first; `k` walks the records in order. */
    const sumInto = (target: GPUTexture, count: number) => {
        const sum = encoder.beginRenderPass({ colorAttachments: [attach(target, 'clear')] });
        sum.setPipeline(accumulate);
        sum.setBindGroup(0, frame.frameGroup);
        for (const end = k + count; k < end; k++) {
            const mesh = frame.sourceMesh(k);
            sum.setBindGroup(1, frame.sourceGroup(k), [k * RECORD_STRIDE_BYTES]);
            sum.setVertexBuffer(0, mesh.offsets);
            sum.setVertexBuffer(1, mesh.uv);
            sum.setIndexBuffer(mesh.indices, 'uint32');
            sum.drawIndexed(mesh.indexCount);
        }
        sum.end();
    };
    frame.groupCounts.forEach((count, g) => {
        if (!count) return;
        sumInto(frame.members, count);
        const mix = encoder.beginRenderPass({
            colorAttachments: [sums, softnesses].map((t) => attach(t, 'load')),
        });
        mix.setPipeline(composite);
        mix.setBindGroup(0, frame.compositeGroup);
        mix.setBindGroup(1, record, [g * RECORD_STRIDE_BYTES]);
        mix.draw(FULLSCREEN_VERTICES);
        mix.end();
    });
    sumInto(frame.luminance, frame.luminanceCount);
    fill({ pipeline: resolve, group: frame.resolveGroup, target: frame.display });
}
