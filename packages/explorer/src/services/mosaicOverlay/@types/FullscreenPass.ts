/**
 * One fullscreen pass of the overlay with a target of its own.
 * `group` is the pipeline's bind group 0; `target` the texture it fills.
 * Targets: the anchor target; the base's blur targets; each chroma pair's strip, coarse result and across target;
 * the canvas's current texture, or gpu-check's float target, for the output pass.
 */
export type FullscreenPass = {
    pipeline: GPURenderPipeline;
    group: GPUBindGroup;
    target: GPUTexture;
};
