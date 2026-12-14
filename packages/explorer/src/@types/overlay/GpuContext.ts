/**
 * The canvas the sky overlay (`services/skyOverlay`) presents to, and its WebGPU context.
 * The context is configured premultiplied, in the browser's preferred format.
 */
export type GpuContext = {
    context: GPUCanvasContext;
    canvas: HTMLCanvasElement;
};
