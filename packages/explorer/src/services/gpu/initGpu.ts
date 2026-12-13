import type { GpuContext } from '../../@types/overlay/GpuContext';

/** Adapter, device, canvas context. Throws without WebGPU or an adapter: the caller reports it. */
export async function initGpu(canvas: HTMLCanvasElement): Promise<GpuContext> {
    if (!navigator.gpu) throw new Error('WebGPU is not supported in this browser');
    const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
    if (!adapter) throw new Error('no WebGPU adapter available');
    const device = await adapter.requestDevice();

    // lib.dom has no 'webgpu' overload of HTMLCanvasElement.getContext (OffscreenCanvas has one).
    const context = canvas.getContext('webgpu') as GPUCanvasContext | null;
    if (!context) throw new Error('the canvas already holds another kind of context');
    const format = navigator.gpu.getPreferredCanvasFormat();
    // Premultiplied: no-data pixels are (0, 0, 0, 0) and Aladin shows through.
    context.configure({ device, format, alphaMode: 'premultiplied' });
    return { device, context, format, canvas };
}
