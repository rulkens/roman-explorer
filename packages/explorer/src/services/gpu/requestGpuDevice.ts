/** The high-performance adapter's device. Throws without WebGPU or an adapter: the caller reports it. */
export async function requestGpuDevice(): Promise<GPUDevice> {
    if (!navigator.gpu) throw new Error('WebGPU is not supported in this browser');
    const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
    if (!adapter) throw new Error('no WebGPU adapter available');
    return adapter.requestDevice();
}
