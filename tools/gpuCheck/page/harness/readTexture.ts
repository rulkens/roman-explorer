import { CHECK_TARGET_PX, READBACK_ROW_BYTES } from '../../gpuCheck.constants';

/** Runs in the page: a CHECK_TARGET_PX square `texture`'s bytes, rows READBACK_ROW_BYTES apart. */
export async function readTexture(device: GPUDevice, texture: GPUTexture): Promise<ArrayBuffer> {
    const px = CHECK_TARGET_PX;
    const readback = device.createBuffer({
        size: READBACK_ROW_BYTES * px,
        usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST,
    });
    const encoder = device.createCommandEncoder();
    encoder.copyTextureToBuffer(
        { texture },
        { buffer: readback, bytesPerRow: READBACK_ROW_BYTES },
        [px, px],
    );
    device.queue.submit([encoder.finish()]);
    await readback.mapAsync(GPUMapMode.READ);
    const bytes = readback.getMappedRange().slice(0);
    readback.unmap();
    return bytes;
}
