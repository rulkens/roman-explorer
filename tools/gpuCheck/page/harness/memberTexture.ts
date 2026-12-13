/** Runs in the page: a 2x2 r32float texture of `values` (row-major), as a member's chunk. */
export function memberTexture(device: GPUDevice, values: number[]): GPUTexture {
    const texture = device.createTexture({
        size: [2, 2],
        format: 'r32float',
        usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
    });
    device.queue.writeTexture({ texture }, new Float32Array(values), { bytesPerRow: 8 }, [2, 2]);
    return texture;
}
