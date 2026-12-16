import type { BoundBlur } from '../../@types/BoundBlur';
import type { SizedTargets } from '../../@types/SizedTargets';

/**
 * The output pass's bind group, which the count pass binds too. Binding order is `layout`'s (`outputGroupLayout`, its
 * table); every caller (the frame renderer and gpu-check) builds it here, so a check proves this order and not a copy of it.
 * The three blurs are sampled through the one `sampler`: the base view's luma, the colour noise chroma and the coverage
 * fill. `screen` is the main view's: its display target and its luminance target, whose alpha is the saturation the
 * white cores read.
 */
export function outputBindGroup(
    device: GPUDevice,
    layout: GPUBindGroupLayout,
    displayBuffer: GPUBuffer,
    screen: Pick<SizedTargets, 'display' | 'luminance'>,
    sampler: GPUSampler,
    { contrast, chroma, fill }: Record<'contrast' | 'chroma' | 'fill', BoundBlur>,
): GPUBindGroup {
    return device.createBindGroup({
        label: 'output-group',
        layout,
        entries: [
            { buffer: displayBuffer },
            screen.display.createView(),
            { buffer: contrast.row },
            contrast.target.createView(),
            sampler,
            { buffer: chroma.row },
            chroma.target.createView(),
            { buffer: fill.row },
            fill.target.createView(),
            screen.luminance.createView(),
        ].map((resource, binding) => ({ binding, resource })),
    });
}
