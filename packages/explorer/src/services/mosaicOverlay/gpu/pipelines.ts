import {
    ANCHOR_TARGET,
    CHROMA_TARGET,
    COMPOSITE_TARGET,
    DISPLAY_TARGET,
    LUMINANCE_TARGET,
    MESH_VERTEX_BUFFERS,
    SOFTNESS_TARGET,
    WEAKEST_SNR_TARGET,
} from '../mosaicOverlay.constants';
import {
    ACCUMULATE_WGSL,
    ANCHOR_WGSL,
    BLUR_DOWN_WGSL,
    CHROMA_WGSL,
    COMPOSITE_WGSL,
    OUTPUT_WGSL,
    RESOLVE_WGSL,
} from '../shaders/overlayShaders.constants';

/**
 * The accumulate pipeline into `target` (the overlay's GROUP_TARGET; the GPU check's unblended rgba32float) and
 * LUMINANCE_TARGET.
 * Explicit layouts: the draw record is a dynamic offset and r32float is only 'unfilterable-float'. r16float
 * chunks bind the same way: hardware filtering would bleed NaN, so the shader filters by hand; their r8uint masks too.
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
    const draw = device.createBindGroupLayout({
        entries: [
            { binding: 0, visibility: both, buffer: { hasDynamicOffset: true } },
            {
                binding: 1,
                visibility: GPUShaderStage.FRAGMENT,
                texture: { sampleType: 'unfilterable-float' },
            },
            { binding: 2, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: 'uint' } },
        ],
    });
    return device.createRenderPipeline({
        layout: device.createPipelineLayout({ bindGroupLayouts: [frame, draw] }),
        vertex: { module, entryPoint: 'vs_accumulate', buffers: MESH_VERTEX_BUFFERS },
        fragment: { module, entryPoint: 'fs_accumulate', targets: [target, LUMINANCE_TARGET] },
    });
}

/** One group's fullscreen composite into COMPOSITE_TARGET, SOFTNESS_TARGET and WEAKEST_SNR_TARGET; explicit: the group record is a dynamic offset. */
export function compositePipeline(device: GPUDevice): GPURenderPipeline {
    const module = device.createShaderModule({ code: COMPOSITE_WGSL });
    const frame = device.createBindGroupLayout({
        entries: [
            { binding: 0, visibility: GPUShaderStage.FRAGMENT, buffer: {} },
            { binding: 1, visibility: GPUShaderStage.FRAGMENT, texture: {} },
        ],
    });
    const group = device.createBindGroupLayout({
        entries: [
            {
                binding: 0,
                visibility: GPUShaderStage.FRAGMENT,
                buffer: { hasDynamicOffset: true },
            },
        ],
    });
    return device.createRenderPipeline({
        layout: device.createPipelineLayout({ bindGroupLayouts: [frame, group] }),
        vertex: { module, entryPoint: 'vs_fullscreen' },
        fragment: {
            module,
            entryPoint: 'fs_composite',
            targets: [COMPOSITE_TARGET, SOFTNESS_TARGET, WEAKEST_SNR_TARGET],
        },
    });
}

/** The fullscreen resolve of the composite pair into DISPLAY_TARGET. */
export function resolvePipeline(device: GPUDevice): GPURenderPipeline {
    const module = device.createShaderModule({ code: RESOLVE_WGSL });
    return device.createRenderPipeline({
        layout: 'auto',
        vertex: { module, entryPoint: 'vs_fullscreen' },
        fragment: { module, entryPoint: 'fs_resolve', targets: [DISPLAY_TARGET] },
    });
}

/** The anchor pass into ANCHOR_TARGET: the balance anchors' colours, one texel each. */
export function anchorPipeline(device: GPUDevice): GPURenderPipeline {
    const module = device.createShaderModule({ code: ANCHOR_WGSL });
    return device.createRenderPipeline({
        layout: 'auto',
        vertex: { module, entryPoint: 'vs_fullscreen' },
        fragment: { module, entryPoint: 'fs_anchor', targets: [ANCHOR_TARGET] },
    });
}

/** A blur's passes into `format`, across with `acrossWgsl`'s tap then down (`blurPasses` takes them in that order). */
export function blurPipelines(
    device: GPUDevice,
    acrossWgsl: string,
    format: GPUTextureFormat,
): GPURenderPipeline[] {
    return [
        [acrossWgsl, 'fs_blurAcross'],
        [BLUR_DOWN_WGSL, 'fs_blurDown'],
    ].map(([code, entryPoint]) => {
        const module = device.createShaderModule({ code });
        return device.createRenderPipeline({
            layout: 'auto',
            vertex: { module, entryPoint: 'vs_fullscreen' },
            fragment: { module, entryPoint, targets: [{ format }] },
        });
    });
}

/** A chroma blur's passes into CHROMA_TARGET (`createChromaPasses` takes them in this order): the f × f box across
 * and down, then the generic blur across and down, both through the pass-through tap. */
export function chromaPipelines(device: GPUDevice): GPURenderPipeline[] {
    const module = device.createShaderModule({ code: CHROMA_WGSL });
    const box = ['fs_chromaBoxAcross', 'fs_chromaBoxDown'].map((entryPoint) =>
        device.createRenderPipeline({
            layout: 'auto',
            vertex: { module, entryPoint: 'vs_fullscreen' },
            fragment: { module, entryPoint, targets: [CHROMA_TARGET] },
        }),
    );
    return [...box, ...blurPipelines(device, BLUR_DOWN_WGSL, CHROMA_TARGET.format)];
}

/** The fullscreen output pass onto the canvas (`format`), premultiplied by the shader itself, so unblended. */
export function outputPipeline(device: GPUDevice, format: GPUTextureFormat): GPURenderPipeline {
    const module = device.createShaderModule({ code: OUTPUT_WGSL });
    return device.createRenderPipeline({
        layout: 'auto',
        vertex: { module, entryPoint: 'vs_fullscreen' },
        fragment: { module, entryPoint: 'fs_output', targets: [{ format }] },
    });
}
