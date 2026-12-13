/**
 * The WebGPU device and the canvas it presents to, as `initGpu` sets them up.
 * The context is configured premultiplied, in the browser's preferred `format`.
 */
export type GpuContext = {
    device: GPUDevice;
    context: GPUCanvasContext;
    format: GPUTextureFormat;
    canvas: HTMLCanvasElement;
};
