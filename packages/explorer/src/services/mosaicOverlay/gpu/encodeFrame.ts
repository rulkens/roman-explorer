import type { FramePasses } from '../@types/FramePasses';
import { encodeFullscreen } from './passes/encodeFullscreen';
import {
    CHROMA_SNR_CAP,
    FULLSCREEN_VERTICES,
    GROUP_RECORD_BYTES,
    RECORD_STRIDE_BYTES,
} from '../mosaicOverlay.constants';

const attach = (
    texture: GPUTexture,
    loadOp: GPULoadOp,
    clear = 0,
): GPURenderPassColorAttachment => ({
    view: texture.createView(),
    loadOp,
    storeOp: 'store',
    clearValue: [clear, 0, 0, 0],
});

/**
 * A frame's pass sequence, shared by the frame renderer and gpu-check so the check proves this order, not a copy of it.
 * The anchor pass when balance is on; clears the composite pair, the luminance target and the weakest SNR (to the
 * cap); per colour group with sources, sums them into the group target (cleared) and their luminance-weighted
 * samples into the luminance target (loaded), then composites the group target into the pair (the group's record at
 * g · RECORD_STRIDE_BYTES); the resolve draws the pair, the luminance target and the anchors into `display`. With
 * nothing drawn every summed alpha stays 0, and the resolve writes coverage 0 there.
 * The blur and output passes follow it.
 */
export function encodeFrame(
    device: GPUDevice,
    encoder: GPUCommandEncoder,
    frame: FramePasses,
): void {
    const { accumulate, composite, resolve, sums, softnesses, luminance, weakest } = frame;
    if (frame.anchor) encodeFullscreen(encoder, [frame.anchor]);
    encoder
        .beginRenderPass({
            colorAttachments: [
                ...[sums, softnesses, luminance].map((t) => attach(t, 'clear')),
                attach(weakest, 'clear', CHROMA_SNR_CAP),
            ],
        })
        .end();
    const record = device.createBindGroup({
        label: 'composite-record-group',
        layout: composite.getBindGroupLayout(1),
        entries: [
            { binding: 0, resource: { buffer: frame.groupBuffer, size: GROUP_RECORD_BYTES } },
        ],
    });
    let k = frame.firstRecord;
    /** Sums the next `count` sources into the group target, cleared first, and the luminance target; `k` walks the
     * records in order. */
    const sumGroup = (count: number) => {
        const sum = encoder.beginRenderPass({
            colorAttachments: [attach(frame.members, 'clear'), attach(luminance, 'load')],
        });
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
        sumGroup(count);
        const mix = encoder.beginRenderPass({
            colorAttachments: [sums, softnesses, weakest].map((t) => attach(t, 'load')),
        });
        mix.setPipeline(composite);
        mix.setBindGroup(0, frame.compositeGroup);
        mix.setBindGroup(1, record, [g * RECORD_STRIDE_BYTES]);
        mix.draw(FULLSCREEN_VERTICES);
        mix.end();
    });
    encodeFullscreen(encoder, [
        { pipeline: resolve, group: frame.resolveGroup, target: frame.display },
    ]);
}
