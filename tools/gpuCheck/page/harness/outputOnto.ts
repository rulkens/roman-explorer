import { encodeOutput } from '../../../../packages/explorer/src/services/mosaicOverlay/gpu/encodeOutput';
import { outputPipeline } from '../../../../packages/explorer/src/services/mosaicOverlay/gpu/pipelines';

/** Runs in the page: the overlay's own output pass after a resolve into `display`, onto `target` (its format). */
export function outputOnto(
    device: GPUDevice,
    encoder: GPUCommandEncoder,
    displayRow: GPUBuffer,
    display: GPUTexture,
    target: GPUTexture,
): void {
    const output = outputPipeline(device, target.format);
    const group = device.createBindGroup({
        layout: output.getBindGroupLayout(0),
        entries: [
            { binding: 0, resource: { buffer: displayRow } },
            { binding: 1, resource: display.createView() },
        ],
    });
    encodeOutput(encoder, { output, group, target });
}
