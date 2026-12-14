import type { BoundBlur } from '../@types/BoundBlur';

/**
 * The output pass's bind group. Binding order is a contract with `output.wgsl`; every caller (the frame loop and
 * gpu-check) builds it here, so a check proves this order and not a copy of it. The three blurs are sampled through
 * the one `sampler`: the base view's luma, the colour noise chroma and the coverage fill.
 */
export function outputBindGroup(
    device: GPUDevice,
    output: GPURenderPipeline,
    displayBuffer: GPUBuffer,
    display: GPUTexture,
    sampler: GPUSampler,
    { contrast, chroma, fill }: Record<'contrast' | 'chroma' | 'fill', BoundBlur>,
): GPUBindGroup {
    return device.createBindGroup({
        layout: output.getBindGroupLayout(0),
        entries: [
            { buffer: displayBuffer },
            display.createView(),
            { buffer: contrast.row },
            contrast.target.createView(),
            sampler,
            { buffer: chroma.row },
            chroma.target.createView(),
            { buffer: fill.row },
            fill.target.createView(),
        ].map((resource, binding) => ({ binding, resource })),
    });
}
