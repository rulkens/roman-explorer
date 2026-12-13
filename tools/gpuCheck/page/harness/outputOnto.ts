import { encodeOutput } from '../../../../packages/explorer/src/services/mosaicOverlay/gpu/encodeOutput';

/** Runs in the page: the overlay's own output pass after a resolve into `display`, onto `target` (`output`'s format). */
export function outputOnto(
    device: GPUDevice,
    encoder: GPUCommandEncoder,
    output: GPURenderPipeline,
    displayRow: GPUBuffer,
    display: GPUTexture,
    target: GPUTexture,
): void {
    const group = device.createBindGroup({
        layout: output.getBindGroupLayout(0),
        entries: [
            { binding: 0, resource: { buffer: displayRow } },
            { binding: 1, resource: display.createView() },
        ],
    });
    encodeOutput(encoder, { output, group, target });
}
