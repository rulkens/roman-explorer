import type { TileReader } from '../../@types/mosaic/export/TileReader';
import { requestGpuDevice } from '../gpu/requestGpuDevice';
import { createOverlayRenderer } from '../mosaicOverlay/createOverlayRenderer';
import { TILE_READER_FORMAT, TILE_READER_TEXEL_BYTES } from './tileReader.constants';
import { paddedRowBytes } from './utils/paddedRowBytes';
import { unpadRows } from './utils/unpadRows';

/**
 * An offscreen renderer on its own device and its own textures, so an export never shares the live overlay's caches
 * or queue. `read` renders the frame's window (the caller's renderWindow) onto a target reused while its size holds,
 * then copies the tile's region out, rows unpadded. A GPU error or a lost device rejects: a failed render maps as
 * zeros, which would otherwise be written as a black tile.
 */
export async function createTileReader(): Promise<TileReader> {
    const device = await requestGpuDevice();
    const renderer = createOverlayRenderer(device, TILE_READER_FORMAT);
    let target: GPUTexture | null = null;

    return {
        uploadLevel: renderer.uploadLevel,
        evict: renderer.evict,
        async read(scene, frame, tile) {
            const [width, height] = frame.window.size;
            const [w, h] = tile.size;
            const rowBytes = paddedRowBytes(w, TILE_READER_TEXEL_BYTES);
            device.pushErrorScope('out-of-memory');
            device.pushErrorScope('validation');
            if (target?.width !== width || target.height !== height) {
                target?.destroy();
                target = device.createTexture({
                    label: 'export-output-target',
                    size: [width, height],
                    format: TILE_READER_FORMAT,
                    usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
                });
            }
            renderer.render(scene, frame, target);
            const buffer = device.createBuffer({
                label: 'export-readback',
                size: rowBytes * h,
                usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST,
            });
            const encoder = device.createCommandEncoder({ label: 'export-readback' });
            const origin = [0, 1].map((i) => tile.origin[i] - frame.window.origin[i]);
            encoder.copyTextureToBuffer(
                { texture: target, origin },
                { buffer, bytesPerRow: rowBytes },
                [w, h],
            );
            device.queue.submit([encoder.finish()]);
            const [invalid, outOfMemory] = [
                await device.popErrorScope(),
                await device.popErrorScope(),
            ];
            const error = invalid ?? outOfMemory;
            if (error) {
                buffer.destroy();
                target.destroy();
                target = null;
                throw new Error(
                    `the GPU could not render a ${width} × ${height} px window: ${error.message}`,
                );
            }
            const mapped = await Promise.race([
                // A lost device aborts the map too, possibly before `lost` settles.
                buffer.mapAsync(GPUMapMode.READ).then(
                    () => true,
                    () => false,
                ),
                device.lost.then(() => false),
            ]);
            if (!mapped) {
                buffer.destroy();
                throw new Error("the export's GPU device was lost before the tile was read back");
            }
            const bytes = unpadRows(
                new Uint8Array(buffer.getMappedRange()),
                w * TILE_READER_TEXEL_BYTES,
                h,
                rowBytes,
            );
            buffer.destroy();
            return new Float32Array(bytes.buffer);
        },
        destroy: () => device.destroy(),
    };
}
