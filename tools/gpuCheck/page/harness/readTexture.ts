import { READBACK_ROW_BYTES } from '../../gpuCheck.constants';

/** Runs in the page: `texture`'s bytes, rows `rowBytes` apart (a multiple of 256; enough for a CHECK_TARGET_PX square). */
export async function readTexture(
    device: GPUDevice,
    texture: GPUTexture,
    rowBytes = READBACK_ROW_BYTES,
): Promise<ArrayBuffer> {
    const readback = device.createBuffer({
        label: 'gpucheck-readback',
        size: rowBytes * texture.height,
        usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST,
    });
    const encoder = device.createCommandEncoder();
    encoder.copyTextureToBuffer({ texture }, { buffer: readback, bytesPerRow: rowBytes }, [
        texture.width,
        texture.height,
    ]);
    device.queue.submit([encoder.finish()]);
    await readback.mapAsync(GPUMapMode.READ);
    const bytes = readback.getMappedRange().slice(0);
    readback.unmap();
    return bytes;
}
