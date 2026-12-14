import type { FullscreenPass } from './FullscreenPass';
import type { GpuMesh } from './GpuMesh';

/**
 * Everything one overlay frame binds and draws, as `encodeFrame` reads it.
 * `members` is the group target; `sums` and `softnesses` the composite pair.
 * Sources are numbered in record order from `firstRecord`, group by group.
 * `sourceGroup(k)` binds record k's texture, the record itself read at k · RECORD_STRIDE_BYTES.
 * A frame's views share one layer buffer, each view's records after the previous view's.
 */
export type FramePasses = {
    /** The anchor pass (balance on), run first: the resolve reads its target. Null with balance off. */
    anchor: FullscreenPass | null;
    accumulate: GPURenderPipeline;
    composite: GPURenderPipeline;
    resolve: GPURenderPipeline;
    /** Bind group 0 of each pipeline: view and display; display and members; display, the pair, luminance, the
     * anchor target and the weakest SNR. */
    frameGroup: GPUBindGroup;
    compositeGroup: GPUBindGroup;
    resolveGroup: GPUBindGroup;
    groupBuffer: GPUBuffer;
    members: GPUTexture;
    sums: GPUTexture;
    softnesses: GPUTexture;
    luminance: GPUTexture;
    /** WEAKEST_SNR_TARGET: the composite's min over groups of their mean colour SNR; the resolve's chroma fade reads it. */
    weakest: GPUTexture;
    /** The resolve's target (DISPLAY_TARGET); the output pass reads it. */
    display: GPUTexture;
    /** Sources per colour group (index = group). */
    groupCounts: number[];
    firstRecord: number;
    sourceGroup: (k: number) => GPUBindGroup;
    sourceMesh: (k: number) => Pick<GpuMesh, 'offsets' | 'uv' | 'indices' | 'indexCount'>;
};
