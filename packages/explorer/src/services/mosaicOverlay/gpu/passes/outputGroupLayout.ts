/**
 * The output pass's group 0, shared by the output pipeline and the count pipeline (visibility FRAGMENT | COMPUTE),
 * so one bind group feeds the screen and its count. Explicit, as two 'auto' layouts never match. Binding numbers,
 * read by `shaders/output/fragment.wesl` and `shaders/histogram/compute.wesl` and built by `outputBindGroup`:
 *
 * | binding | holds |
 * | --- | --- |
 * | 0 | the display row (uniform `Display`) |
 * | 1 | the main view's display target, textureLoad only (gpu-check binds rgba32float, so unfilterable) |
 * | 2, 3 | local contrast's BlurFrame row and its down target, the base view's blurred log luma |
 * | 4 | the filtering sampler the three blurs are sampled through |
 * | 5, 6 | the colour noise blur's row and target |
 * | 7, 8 | the coverage fill's row and target |
 * | 9 | the main view's luminance target, textureLoad only, read for its alpha (Σ sat) |
 */
export function outputGroupLayout(device: GPUDevice): GPUBindGroupLayout {
    const visibility = GPUShaderStage.FRAGMENT | GPUShaderStage.COMPUTE;
    const row: GPUBufferBindingLayout = {};
    const loaded: GPUTextureBindingLayout = { sampleType: 'unfilterable-float' };
    const sampled: GPUTextureBindingLayout = { sampleType: 'float' };
    return device.createBindGroupLayout({
        label: 'output-group-layout',
        entries: (
            [
                { buffer: row },
                { texture: loaded },
                { buffer: row },
                { texture: sampled },
                { sampler: { type: 'filtering' } },
                { buffer: row },
                { texture: sampled },
                { buffer: row },
                { texture: sampled },
                { texture: loaded },
            ] satisfies Omit<GPUBindGroupLayoutEntry, 'binding' | 'visibility'>[]
        ).map((entry, binding) => ({ binding, visibility, ...entry })),
    });
}
