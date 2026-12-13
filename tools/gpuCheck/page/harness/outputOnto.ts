import { encodeFullscreen } from '../../../../packages/explorer/src/services/mosaicOverlay/gpu/encodeFullscreen';
import {
    LOCAL_CONTRAST_BYTES,
    LOCAL_CONTRAST_SAMPLER,
    LOCAL_CONTRAST_TARGET,
} from '../../../../packages/explorer/src/services/mosaicOverlay/mosaicOverlay.constants';

/**
 * Runs in the page: the overlay's own output pass after a resolve into `display`, onto `target` (`output`'s format).
 * No base view: a 1×1 blank base and a zero contrast row, which the identity contrast these cases draw never reads.
 */
export function outputOnto(
    device: GPUDevice,
    encoder: GPUCommandEncoder,
    output: GPURenderPipeline,
    displayRow: GPUBuffer,
    display: GPUTexture,
    target: GPUTexture,
): void {
    const base = device.createTexture({
        size: [1, 1],
        format: LOCAL_CONTRAST_TARGET.format,
        usage: GPUTextureUsage.TEXTURE_BINDING,
    });
    const contrastRow = device.createBuffer({
        size: LOCAL_CONTRAST_BYTES,
        usage: GPUBufferUsage.UNIFORM,
    });
    const group = device.createBindGroup({
        layout: output.getBindGroupLayout(0),
        entries: [
            { binding: 0, resource: { buffer: displayRow } },
            { binding: 1, resource: display.createView() },
            { binding: 2, resource: { buffer: contrastRow } },
            { binding: 3, resource: base.createView() },
            { binding: 4, resource: device.createSampler(LOCAL_CONTRAST_SAMPLER) },
        ],
    });
    encodeFullscreen(encoder, [{ pipeline: output, group, target }]);
}
