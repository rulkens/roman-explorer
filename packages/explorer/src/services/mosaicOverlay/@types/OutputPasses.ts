/** What `encodeOutput` binds and draws: `group` is the output pipeline's bind group 0 (display row, display target). */
export type OutputPasses = {
    output: GPURenderPipeline;
    group: GPUBindGroup;
    /** The canvas's current texture; gpu-check's float target. */
    target: GPUTexture;
};
