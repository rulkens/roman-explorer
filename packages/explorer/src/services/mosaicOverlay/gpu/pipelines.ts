import { createShaderModuleWithDevLog } from '@roman-explorer/shared/services/gpu/shaderCompileLogger';
import {
    ANCHOR_TARGET,
    CHROMA_TARGET,
    COMPOSITE_TARGET,
    DISPLAY_TARGET,
    LOCAL_CONTRAST_TARGET,
    LUMINANCE_TARGET,
    MESH_VERTEX_BUFFERS,
    SOFTNESS_TARGET,
    WEAKEST_SNR_TARGET,
} from '../mosaicOverlay.constants';
import accumulateFragment from '../shaders/accumulate/fragment.wesl?static';
import accumulateVertex from '../shaders/accumulate/vertex.wesl?static';
import chromaBoxFragment from '../shaders/blur/chromaBoxFragment.wesl?static';
import contrastFragment from '../shaders/blur/contrastFragment.wesl?static';
import histogramCompute from '../shaders/histogram/compute.wesl?static';
import texelFragment from '../shaders/blur/texelFragment.wesl?static';
import blurVertex from '../shaders/blur/vertex.wesl?static';
import anchorFragment from '../shaders/mix/anchorFragment.wesl?static';
import compositeFragment from '../shaders/mix/compositeFragment.wesl?static';
import resolveFragment from '../shaders/mix/resolveFragment.wesl?static';
import mixVertex from '../shaders/mix/vertex.wesl?static';
import outputFragment from '../shaders/output/fragment.wesl?static';
import outputVertex from '../shaders/output/vertex.wesl?static';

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
    const vertex = createShaderModuleWithDevLog(device, accumulateVertex, 'accumulate/vertex');
    const fragment = createShaderModuleWithDevLog(
        device,
        accumulateFragment,
        'accumulate/fragment',
    );
    const both = GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT;
    const frame = device.createBindGroupLayout({
        label: 'accumulate-frame-bgl',
        entries: [
            { binding: 0, visibility: both, buffer: {} },
            { binding: 1, visibility: both, buffer: {} },
        ],
    });
    const draw = device.createBindGroupLayout({
        label: 'accumulate-draw-bgl',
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
        label: 'accumulate-pipeline',
        layout: device.createPipelineLayout({
            label: 'accumulate-layout',
            bindGroupLayouts: [frame, draw],
        }),
        vertex: { module: vertex, entryPoint: 'vs', buffers: MESH_VERTEX_BUFFERS },
        fragment: { module: fragment, entryPoint: 'fs', targets: [target, LUMINANCE_TARGET] },
    });
}

/** A fullscreen family's vertex stage (`<family>/vertex.wesl`), which every pass of the family shares. */
function fullscreenVertex(device: GPUDevice, code: string, family: string): GPUVertexState {
    return {
        module: createShaderModuleWithDevLog(device, code, `${family}/vertex`),
        entryPoint: 'vs',
    };
}

/** One group's fullscreen composite into COMPOSITE_TARGET, SOFTNESS_TARGET and WEAKEST_SNR_TARGET; explicit: the group record is a dynamic offset. */
export function compositePipeline(device: GPUDevice): GPURenderPipeline {
    const fragment = createShaderModuleWithDevLog(
        device,
        compositeFragment,
        'mix/compositeFragment',
    );
    const frame = device.createBindGroupLayout({
        label: 'composite-frame-bgl',
        entries: [
            { binding: 0, visibility: GPUShaderStage.FRAGMENT, buffer: {} },
            { binding: 1, visibility: GPUShaderStage.FRAGMENT, texture: {} },
        ],
    });
    const group = device.createBindGroupLayout({
        label: 'composite-group-bgl',
        entries: [
            {
                binding: 0,
                visibility: GPUShaderStage.FRAGMENT,
                buffer: { hasDynamicOffset: true },
            },
        ],
    });
    return device.createRenderPipeline({
        label: 'composite-pipeline',
        layout: device.createPipelineLayout({
            label: 'composite-layout',
            bindGroupLayouts: [frame, group],
        }),
        vertex: fullscreenVertex(device, mixVertex, 'mix'),
        fragment: {
            module: fragment,
            entryPoint: 'fs',
            targets: [COMPOSITE_TARGET, SOFTNESS_TARGET, WEAKEST_SNR_TARGET],
        },
    });
}

/** The fullscreen resolve of the composite pair into DISPLAY_TARGET. */
export function resolvePipeline(device: GPUDevice): GPURenderPipeline {
    const module = createShaderModuleWithDevLog(device, resolveFragment, 'mix/resolveFragment');
    return device.createRenderPipeline({
        label: 'resolve-pipeline',
        layout: 'auto',
        vertex: fullscreenVertex(device, mixVertex, 'mix'),
        fragment: { module, entryPoint: 'fs', targets: [DISPLAY_TARGET] },
    });
}

/** The anchor pass into ANCHOR_TARGET: the balance anchors' colours, one texel each. */
export function anchorPipeline(device: GPUDevice): GPURenderPipeline {
    const module = createShaderModuleWithDevLog(device, anchorFragment, 'mix/anchorFragment');
    return device.createRenderPipeline({
        label: 'anchor-pipeline',
        layout: 'auto',
        vertex: fullscreenVertex(device, mixVertex, 'mix'),
        fragment: { module, entryPoint: 'fs', targets: [ANCHOR_TARGET] },
    });
}

/** A blur's passes into `format`, across with `across`'s tap then down through the pass-through tap (`blurPasses`
 * takes them in that order). */
function blurPipelines(
    device: GPUDevice,
    across: GPUShaderModule,
    format: GPUTextureFormat,
): GPURenderPipeline[] {
    const down = createShaderModuleWithDevLog(device, texelFragment, 'blur/texelFragment');
    return (
        [
            [across, 'fsAcross', 'blur-across'],
            [down, 'fsDown', 'blur-down'],
        ] as const
    ).map(([module, entryPoint, pass]) =>
        device.createRenderPipeline({
            label: `${pass}-pipeline`,
            layout: 'auto',
            vertex: fullscreenVertex(device, blurVertex, 'blur'),
            fragment: { module, entryPoint, targets: [{ format }] },
        }),
    );
}

/** Local contrast's blur of the base view into LOCAL_CONTRAST_TARGET: the log-luma tap across, then down. */
export function localContrastPipelines(device: GPUDevice): GPURenderPipeline[] {
    const across = createShaderModuleWithDevLog(device, contrastFragment, 'blur/contrastFragment');
    return blurPipelines(device, across, LOCAL_CONTRAST_TARGET.format);
}

/** A chroma blur's passes into CHROMA_TARGET (`createChromaPasses` takes them in this order): the f × f box across
 * and down, then the generic blur across and down, both through the pass-through tap. */
export function chromaPipelines(device: GPUDevice): GPURenderPipeline[] {
    const module = createShaderModuleWithDevLog(
        device,
        chromaBoxFragment,
        'blur/chromaBoxFragment',
    );
    const box = [
        ['fsAcross', 'chroma-box-across-pipeline'],
        ['fsDown', 'chroma-box-down-pipeline'],
    ].map(([entryPoint, label]) =>
        device.createRenderPipeline({
            label,
            layout: 'auto',
            vertex: fullscreenVertex(device, blurVertex, 'blur'),
            fragment: { module, entryPoint, targets: [CHROMA_TARGET] },
        }),
    );
    const across = createShaderModuleWithDevLog(device, texelFragment, 'blur/texelFragment');
    return [...box, ...blurPipelines(device, across, CHROMA_TARGET.format)];
}

/** The fullscreen output pass onto the canvas (`format`), premultiplied by the shader itself, so unblended. `layout` is
 * `outputGroupLayout`'s, which the count pipeline shares. */
export function outputPipeline(
    device: GPUDevice,
    format: GPUTextureFormat,
    layout: GPUBindGroupLayout,
): GPURenderPipeline {
    const module = createShaderModuleWithDevLog(device, outputFragment, 'output/fragment');
    return device.createRenderPipeline({
        label: 'output-pipeline',
        layout: device.createPipelineLayout({ label: 'output-layout', bindGroupLayouts: [layout] }),
        vertex: fullscreenVertex(device, outputVertex, 'output'),
        fragment: { module, entryPoint: 'fs', targets: [{ format }] },
    });
}

/** histogram/compute.wesl: group 0 the output group (`layout`, `outputGroupLayout`'s), group 1 the bins. */
export function histogramCountPipeline(
    device: GPUDevice,
    layout: GPUBindGroupLayout,
): GPUComputePipeline {
    const module = createShaderModuleWithDevLog(device, histogramCompute, 'histogram/compute');
    const bins = device.createBindGroupLayout({
        label: 'histogram-bins-bgl',
        entries: [{ binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } }],
    });
    return device.createComputePipeline({
        label: 'histogram-count-pipeline',
        layout: device.createPipelineLayout({
            label: 'histogram-count-layout',
            bindGroupLayouts: [layout, bins],
        }),
        compute: { module, entryPoint: 'count' },
    });
}
