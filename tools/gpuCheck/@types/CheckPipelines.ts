import type { FramePasses } from '../../../packages/explorer/src/services/mosaicOverlay/@types/FramePasses';

/**
 * The overlay's pipelines as gpu-check compiles them, once per check.
 * `output` writes `format`, the check's one target format; `outputLayout` is its group 0, which `histogramCount` (the
 * count pass) shares.
 * `blurs` are the base view's across and down passes, `chroma` the chroma blur's box across and down, then blur across and down; `anchor` the balance anchors' pass.
 */
export type CheckPipelines = Pick<FramePasses, 'accumulate' | 'composite' | 'resolve'> & {
    format: GPUTextureFormat;
    output: GPURenderPipeline;
    outputLayout: GPUBindGroupLayout;
    histogramCount: GPUComputePipeline;
    blurs: GPURenderPipeline[];
    chroma: GPURenderPipeline[];
    anchor: GPURenderPipeline;
};
