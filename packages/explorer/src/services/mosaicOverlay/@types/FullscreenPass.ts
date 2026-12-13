/** One fullscreen pass with a target of its own: `group` is the pipeline's bind group 0, `target` the texture it fills
 * (the anchor target; the base's blur targets; the canvas's current texture, or gpu-check's float target, for the
 * output pass). */
export type FullscreenPass = {
    pipeline: GPURenderPipeline;
    group: GPUBindGroup;
    target: GPUTexture;
};
