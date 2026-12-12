/** A WebGPU device and the canvas it presents to, configured premultiplied in the browser's preferred `format`. */
export type GpuContext = {
    device: GPUDevice;
    context: GPUCanvasContext;
    format: GPUTextureFormat;
    canvas: HTMLCanvasElement;
};
