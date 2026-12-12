/** Whether the WebGPU overlay exists: `pending` until `SkyViewContainer` has tried to create it. */
export type GpuStatus = 'pending' | 'ready' | 'unsupported' | 'lost';
