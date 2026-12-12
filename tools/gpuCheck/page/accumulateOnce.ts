import { DEG } from '@roman-explorer/data/skycells.constants';
import type { LevelImage } from '@roman-explorer/data/@types/levels/LevelImage';
import {
    LAYER_RECORD_BYTES,
    SOFTNESS_TARGET,
} from '../../../packages/explorer/src/services/mosaicOverlay/mosaicOverlay.constants';
import { packDisplay } from '../../../packages/explorer/src/services/mosaicOverlay/utils/packDisplay';
import { packView } from '../../../packages/explorer/src/services/mosaicOverlay/utils/packView';
import { viewBasis } from '../../../packages/explorer/src/services/mosaicOverlay/utils/viewBasis';
import type { AccumulateCase } from '../@types/AccumulateCase';
import { CHECK_TARGET_PX, CHECK_VIEW, READBACK_ROW_BYTES } from '../gpuCheck.constants';
import { cornerOffsets } from './cornerOffsets';
import { gpuBuffer } from './gpuBuffer';

function r32float(device: GPUDevice, { width, height, data }: LevelImage): GPUTexture {
    const texture = device.createTexture({
        size: [width, height],
        format: 'r32float',
        usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
    });
    device.queue.writeTexture(
        { texture },
        data as Float32Array<ArrayBuffer>,
        { bytesPerRow: width * 4 },
        [width, height],
    );
    return texture;
}

/**
 * Runs in the page: the real accumulate shader draws one quad over the CHECK_TARGET_PX target. Returns both
 * targets read back, rows READBACK_ROW_BYTES apart: `sums` the rgba32float (4 floats a texel), `softnesses` the
 * r16float softness target as raw half-float bits (1 a texel).
 */
export async function accumulateOnce(
    device: GPUDevice,
    pipeline: GPURenderPipeline,
    { values, display: shown, draw: drawn, sigma, stretchSigma }: AccumulateCase,
) {
    const px = CHECK_TARGET_PX;
    const view = packView(viewBasis(CHECK_VIEW.centre, CHECK_VIEW.rotationDeg), CHECK_VIEW);
    const { display, layers } = packDisplay(shown, [drawn]);
    const texture = r32float(device, { width: 2, height: 2, data: new Float32Array(values) });
    const formats: GPUTextureFormat[] = ['rgba32float', SOFTNESS_TARGET.format];
    const targets = formats.map((format) =>
        device.createTexture({
            size: [px, px],
            format,
            usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
        }),
    );
    const frame = device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [
            { binding: 0, resource: { buffer: gpuBuffer(device, view, GPUBufferUsage.UNIFORM) } },
            {
                binding: 1,
                resource: { buffer: gpuBuffer(device, display, GPUBufferUsage.UNIFORM) },
            },
        ],
    });
    const layer = gpuBuffer(device, layers, GPUBufferUsage.UNIFORM);
    const draw = device.createBindGroup({
        layout: pipeline.getBindGroupLayout(1),
        entries: [
            { binding: 0, resource: { buffer: layer, size: LAYER_RECORD_BYTES } },
            { binding: 1, resource: texture.createView() },
            { binding: 2, resource: r32float(device, sigma).createView() },
            { binding: 3, resource: r32float(device, stretchSigma).createView() },
        ],
    });
    const readbacks = targets.map(() =>
        device.createBuffer({
            size: READBACK_ROW_BYTES * px,
            usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST,
        }),
    );
    const encoder = device.createCommandEncoder();
    const pass = encoder.beginRenderPass({
        colorAttachments: targets.map((target) => ({
            view: target.createView(),
            loadOp: 'clear',
            storeOp: 'store',
            clearValue: [0, 0, 0, 0],
        })),
    });
    pass.setPipeline(pipeline);
    pass.setBindGroup(0, frame);
    pass.setBindGroup(1, draw, [0]);
    pass.setVertexBuffer(
        0,
        gpuBuffer(device, cornerOffsets(CHECK_VIEW.fovDeg * DEG), GPUBufferUsage.VERTEX),
    );
    pass.setVertexBuffer(
        1,
        gpuBuffer(device, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), GPUBufferUsage.VERTEX),
    );
    pass.setIndexBuffer(
        gpuBuffer(device, new Uint32Array([0, 1, 2, 1, 3, 2]), GPUBufferUsage.INDEX),
        'uint32',
    );
    pass.drawIndexed(6);
    pass.end();
    targets.forEach((target, k) =>
        encoder.copyTextureToBuffer(
            { texture: target },
            { buffer: readbacks[k], bytesPerRow: READBACK_ROW_BYTES },
            [px, px],
        ),
    );
    device.queue.submit([encoder.finish()]);
    const [sums, halves] = await Promise.all(
        readbacks.map(async (readback) => {
            await readback.mapAsync(GPUMapMode.READ);
            const bytes = readback.getMappedRange().slice(0);
            readback.unmap();
            return bytes;
        }),
    );
    return { sums: new Float32Array(sums), softnesses: new Uint16Array(halves) };
}
