/**
 * The output pass's bind group. Binding order is a contract with `output.wgsl`; every caller (the frame loop and
 * gpu-check) builds it here, so a check proves this order and not a copy of it.
 */
export function outputBindGroup(
    device: GPUDevice,
    output: GPURenderPipeline,
    displayBuffer: GPUBuffer,
    display: GPUTexture,
    contrastBuffer: GPUBuffer,
    base: GPUTexture,
    sampler: GPUSampler,
    chromaBuffer: GPUBuffer,
    chroma: GPUTexture,
): GPUBindGroup {
    return device.createBindGroup({
        layout: output.getBindGroupLayout(0),
        entries: [
            { binding: 0, resource: { buffer: displayBuffer } },
            { binding: 1, resource: display.createView() },
            { binding: 2, resource: { buffer: contrastBuffer } },
            { binding: 3, resource: base.createView() },
            { binding: 4, resource: sampler },
            { binding: 5, resource: { buffer: chromaBuffer } },
            { binding: 6, resource: chroma.createView() },
        ],
    });
}
