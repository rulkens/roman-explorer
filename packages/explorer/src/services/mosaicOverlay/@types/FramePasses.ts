import type { FullscreenPass } from './FullscreenPass';
import type { GpuMesh } from './GpuMesh';

/**
 * Everything one overlay frame binds and draws, as `encodeFrame` reads it.
 * `members` is the group target; `sums` and `softnesses` the composite pair.
 * Sources are numbered in record order from `firstRecord`: every group's, then the luminance filter's.
 * `sourceGroup(k)` binds record k's texture, the record itself read at k · RECORD_STRIDE_BYTES.
 * A frame's views share one layer buffer, each view's records after the previous view's.
 */
export type FramePasses = {
    /** The anchor pass (balance on), run first: the resolve reads its target. Null with balance off. */
    anchor: FullscreenPass | null;
    accumulate: GPURenderPipeline;
    composite: GPURenderPipeline;
    resolve: GPURenderPipeline;
    /** Bind group 0 of each pipeline: view and display; display and members; display, the pair, luminance and the
     * anchor target. */
    frameGroup: GPUBindGroup;
    compositeGroup: GPUBindGroup;
    resolveGroup: GPUBindGroup;
    groupBuffer: GPUBuffer;
    members: GPUTexture;
    sums: GPUTexture;
    softnesses: GPUTexture;
    luminance: GPUTexture;
    /** The resolve's target (DISPLAY_TARGET); the output pass reads it. */
    display: GPUTexture;
    /** Sources per colour group (index = group), then the luminance filter's count. */
    groupCounts: number[];
    firstRecord: number;
    luminanceCount: number;
    sourceGroup: (k: number) => GPUBindGroup;
    sourceMesh: (k: number) => Pick<GpuMesh, 'offsets' | 'uv' | 'indices' | 'indexCount'>;
};
