import { ACCUMULATE_WGSL } from '../../../packages/explorer/src/services/mosaicOverlay/shaders/overlayShaders.constants';

/** The accumulate pipeline with the overlay's bind group layouts, writing an rgba32float target unblended (one draw;
 * rgba32float is not blendable without a feature). */
export function accumulatePipeline(device: GPUDevice): GPURenderPipeline {
    const module = device.createShaderModule({ code: ACCUMULATE_WGSL });
    const both = GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT;
    const frame = device.createBindGroupLayout({
        entries: [
            { binding: 0, visibility: both, buffer: {} },
            { binding: 1, visibility: both, buffer: {} },
        ],
    });
    const draw = device.createBindGroupLayout({
        entries: [
            { binding: 0, visibility: both, buffer: { hasDynamicOffset: true } },
            {
                binding: 1,
                visibility: GPUShaderStage.FRAGMENT,
                texture: { sampleType: 'unfilterable-float' },
            },
        ],
    });
    return device.createRenderPipeline({
        layout: device.createPipelineLayout({ bindGroupLayouts: [frame, draw] }),
        vertex: {
            module,
            entryPoint: 'vs_accumulate',
            buffers: [
                {
                    arrayStride: 12,
                    attributes: [{ shaderLocation: 0, offset: 0, format: 'float32x3' }],
                },
                {
                    arrayStride: 8,
                    attributes: [{ shaderLocation: 1, offset: 0, format: 'float32x2' }],
                },
            ],
        },
        fragment: { module, entryPoint: 'fs_accumulate', targets: [{ format: 'rgba32float' }] },
    });
}
