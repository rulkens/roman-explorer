/**
 * A blur as the output pass binds it: its row (a BlurFrame, `packBlurFrame`) and the target it samples.
 */
export type BoundBlur = { row: GPUBuffer; target: GPUTexture };
