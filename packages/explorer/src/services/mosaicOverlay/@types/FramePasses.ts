import type { GpuMesh } from './GpuMesh';

/**
 * Everything one overlay frame binds and draws, as `encodeFrame` reads it.
 * `members` is the group target; `sums` and `softnesses` the composite pair.
 * Sources are numbered in record order: every group's, then the luminance filter's.
 * `sourceGroup(k)` binds record k's texture, the record itself read at k · RECORD_STRIDE_BYTES.
 */
export type FramePasses = {
    accumulate: GPURenderPipeline;
    composite: GPURenderPipeline;
    resolve: GPURenderPipeline;
    /** Bind group 0 of each pipeline: view and display; display and members; display, the pair and luminance. */
    frameGroup: GPUBindGroup;
    compositeGroup: GPUBindGroup;
    resolveGroup: GPUBindGroup;
    groupBuffer: GPUBuffer;
    members: GPUTexture;
    sums: GPUTexture;
    softnesses: GPUTexture;
    luminance: GPUTexture;
    output: GPUTexture;
    /** Sources per colour group (index = group), then the luminance filter's count. */
    groupCounts: number[];
    luminanceCount: number;
    sourceGroup: (k: number) => GPUBindGroup;
    sourceMesh: (k: number) => Pick<GpuMesh, 'offsets' | 'uv' | 'indices' | 'indexCount'>;
};
