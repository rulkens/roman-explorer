import { MESH_VERTEX_BUFFERS, SOFTNESS_TARGET } from '../mosaicOverlay.constants';
import { ACCUMULATE_WGSL, RESOLVE_WGSL } from '../shaders/overlayShaders.constants';

/**
 * The accumulate pipeline into `target` (the overlay's blended rgba16float; the GPU check's unblended rgba32float)
 * and SOFTNESS_TARGET. Explicit layouts: the draw record is a dynamic offset and r32float is only 'unfilterable-float'.
 */
export function accumulatePipeline(
    device: GPUDevice,
    target: GPUColorTargetState,
): GPURenderPipeline {
    const module = device.createShaderModule({ code: ACCUMULATE_WGSL });
    const both = GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT;
    const frame = device.createBindGroupLayout({
        entries: [
            { binding: 0, visibility: both, buffer: {} },
            { binding: 1, visibility: both, buffer: {} },
        ],
    });
    const r32float = (binding: number): GPUBindGroupLayoutEntry => ({
        binding,
        visibility: GPUShaderStage.FRAGMENT,
        texture: { sampleType: 'unfilterable-float' },
    });
    const draw = device.createBindGroupLayout({
        entries: [
            { binding: 0, visibility: both, buffer: { hasDynamicOffset: true } },
            r32float(1),
            r32float(2),
            r32float(3),
        ],
    });
    return device.createRenderPipeline({
        layout: device.createPipelineLayout({ bindGroupLayouts: [frame, draw] }),
        vertex: { module, entryPoint: 'vs_accumulate', buffers: MESH_VERTEX_BUFFERS },
        fragment: { module, entryPoint: 'fs_accumulate', targets: [target, SOFTNESS_TARGET] },
    });
}

/** The fullscreen resolve onto the canvas (`format`), premultiplied by the shader itself, so unblended. */
export function resolvePipeline(device: GPUDevice, format: GPUTextureFormat): GPURenderPipeline {
    const module = device.createShaderModule({ code: RESOLVE_WGSL });
    return device.createRenderPipeline({
        layout: 'auto',
        vertex: { module, entryPoint: 'vs_resolve' },
        fragment: { module, entryPoint: 'fs_resolve', targets: [{ format }] },
    });
}
