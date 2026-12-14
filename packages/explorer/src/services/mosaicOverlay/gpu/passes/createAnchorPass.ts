import type { FullscreenPass } from '../../@types/FullscreenPass';
import {
    ANCHOR_BUFFER_BYTES,
    ANCHOR_TARGET,
    ANCHOR_TARGET_SIZE,
} from '../../mosaicOverlay.constants';

/**
 * The anchor target every view's resolve binds, and `passOver(records)`, the anchor pass over packDisplay's anchors,
 * or null when there are none (balance off: the resolve's balanceOn 0 leaves the target unread). Shared by the frame
 * renderer and gpu-check, as `encodeFrame` is.
 */
export function createAnchorPass(
    device: GPUDevice,
    pipeline: GPURenderPipeline,
    displayBuffer: GPUBuffer,
) {
    const target = device.createTexture({
        label: 'anchor-target',
        size: ANCHOR_TARGET_SIZE,
        format: ANCHOR_TARGET.format,
        usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
    });
    const buffer = device.createBuffer({
        label: 'anchor-records',
        size: ANCHOR_BUFFER_BYTES,
        usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
    });
    return {
        target,
        passOver(records: Float32Array<ArrayBuffer>): FullscreenPass | null {
            if (!records.length) return null;
            device.queue.writeBuffer(buffer, 0, records);
            const group = device.createBindGroup({
                label: 'anchor-group',
                layout: pipeline.getBindGroupLayout(0),
                entries: [
                    { binding: 0, resource: { buffer: displayBuffer } },
                    { binding: 1, resource: { buffer, size: records.byteLength } },
                ],
            });
            return { pipeline, group, target };
        },
    };
}
