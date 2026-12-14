/** A device buffer `label` holding `data` (also a copy destination). */
export function gpuBuffer(
    device: GPUDevice,
    data: ArrayBufferView<ArrayBuffer>,
    usage: number,
    label: string,
): GPUBuffer {
    const b = device.createBuffer({
        label,
        size: data.byteLength,
        usage: usage | GPUBufferUsage.COPY_DST,
    });
    device.queue.writeBuffer(b, 0, data);
    return b;
}
