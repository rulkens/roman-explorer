/**
 * Whether the WebGPU mosaic overlay can draw, as the mosaic slice records it.
 * `pending` until `SkyViewContainer` has tried to create it; `unsupported` when that failed.
 * `lost`: the device was lost later, and the overlay is gone from the saga context.
 */
export type GpuStatus = 'pending' | 'ready' | 'unsupported' | 'lost';
