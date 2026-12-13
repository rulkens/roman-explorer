/** A device buffer holding `data` (also a copy destination). */
export function gpuBuffer(
    device: GPUDevice,
    data: ArrayBufferView<ArrayBuffer>,
    usage: number,
): GPUBuffer {
    const b = device.createBuffer({
        size: data.byteLength,
        usage: usage | GPUBufferUsage.COPY_DST,
    });
    device.queue.writeBuffer(b, 0, data);
    return b;
}
