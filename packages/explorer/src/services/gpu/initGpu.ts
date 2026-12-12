import type { GpuContext } from '../../@types/overlay/GpuContext';

/**
 * Adapter, device, canvas context. `requestDevice` rejects a feature the adapter lacks, a limit above its maximum
 * and a limit key it does not know, so the ask is dropped-and-clamped against the adapter first; what was granted
 * lives on `device.features` / `device.limits`. Throws without WebGPU or an adapter: the caller reports it.
 */
export async function initGpu(
    canvas: HTMLCanvasElement,
    options?: Pick<GPUDeviceDescriptor, 'requiredFeatures' | 'requiredLimits'>,
): Promise<GpuContext> {
    if (!navigator.gpu) throw new Error('WebGPU is not supported in this browser');
    const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
    if (!adapter) throw new Error('no WebGPU adapter available');

    const requiredFeatures = (options?.requiredFeatures ?? []).filter((f) =>
        adapter.features.has(f),
    );
    const adapterLimits = adapter.limits as unknown as Record<string, number | undefined>;
    const requiredLimits: Record<string, number> = {};
    for (const [key, value] of Object.entries(options?.requiredLimits ?? {})) {
        const max = adapterLimits[key];
        if (max !== undefined && value !== undefined) requiredLimits[key] = Math.min(value, max);
    }
    const device = await adapter.requestDevice({ requiredFeatures, requiredLimits });

    // lib.dom has no 'webgpu' overload of HTMLCanvasElement.getContext (OffscreenCanvas has one).
    const context = canvas.getContext('webgpu') as GPUCanvasContext | null;
    if (!context) throw new Error('the canvas already holds another kind of context');
    const format = navigator.gpu.getPreferredCanvasFormat();
    // Premultiplied: no-data pixels are (0, 0, 0, 0) and Aladin shows through.
    context.configure({ device, format, alphaMode: 'premultiplied' });
    return { device, context, format, canvas };
}
