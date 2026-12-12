/**
 * Runs in the page (imported through Vite by gpuCheck.ts): the real resolve shader over one rgba16float texel
 * past white, onto a 1x1 rgba8unorm target, read back as bytes.
 */
import { initGpu } from '../../../packages/explorer/src/services/gpu/initGpu';
import { resolvePipeline } from '../../../packages/explorer/src/services/mosaicOverlay/gpu/pipelines';
import { SOFTNESS_TARGET } from '../../../packages/explorer/src/services/mosaicOverlay/mosaicOverlay.constants';
import { packDisplay } from '../../../packages/explorer/src/services/mosaicOverlay/utils/packDisplay';
import type { GpuCheckResult } from '../@types/GpuCheckResult';
import { gpuBuffer } from './gpuBuffer';
import {
    HIGHLIGHT_DISPLAY,
    HIGHLIGHT_EXPECTED_BYTES,
    HIGHLIGHT_SUMMED,
    HIGHLIGHT_TOLERANCE_BYTES,
    READBACK_ROW_BYTES,
} from '../gpuCheck.constants';

/** A bright pixel keeps its hue: the resolve scales all three channels by 1/max instead of clamping each. */
export async function highlightCheck(): Promise<GpuCheckResult[]> {
    const { device } = await initGpu(document.createElement('canvas'));
    device.pushErrorScope('validation');
    const pipeline = resolvePipeline(device, 'rgba8unorm');
    // A clear writes the texel: the format converts the value, so no half-float packing here.
    const summed = device.createTexture({
        size: [1, 1],
        format: 'rgba16float',
        usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
    });
    // add mode never reads the softness target; it is bound because the resolve's layout has it (zero-initialised).
    const softnesses = device.createTexture({
        size: [1, 1],
        format: SOFTNESS_TARGET.format,
        usage: GPUTextureUsage.TEXTURE_BINDING,
    });
    const target = device.createTexture({
        size: [1, 1],
        format: 'rgba8unorm',
        usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
    });
    const { display } = packDisplay(HIGHLIGHT_DISPLAY, []);
    const frame = device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [
            {
                binding: 0,
                resource: { buffer: gpuBuffer(device, display, GPUBufferUsage.UNIFORM) },
            },
            { binding: 1, resource: summed.createView() },
            { binding: 2, resource: softnesses.createView() },
        ],
    });
    const readback = device.createBuffer({
        size: READBACK_ROW_BYTES,
        usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST,
    });
    const encoder = device.createCommandEncoder();
    encoder
        .beginRenderPass({
            colorAttachments: [
                {
                    view: summed.createView(),
                    loadOp: 'clear',
                    storeOp: 'store',
                    clearValue: HIGHLIGHT_SUMMED,
                },
            ],
        })
        .end();
    const pass = encoder.beginRenderPass({
        colorAttachments: [{ view: target.createView(), loadOp: 'clear', storeOp: 'store' }],
    });
    pass.setPipeline(pipeline);
    pass.setBindGroup(0, frame);
    pass.draw(3);
    pass.end();
    encoder.copyTextureToBuffer(
        { texture: target },
        { buffer: readback, bytesPerRow: READBACK_ROW_BYTES },
        [1, 1],
    );
    device.queue.submit([encoder.finish()]);
    const error = await device.popErrorScope();
    if (error) return [{ name: 'highlight-hue', pass: false, detail: error.message }];
    await readback.mapAsync(GPUMapMode.READ);
    const bytes = Array.from(new Uint8Array(readback.getMappedRange(), 0, 4));
    readback.unmap();
    const worst = Math.max(...bytes.map((b, i) => Math.abs(b - HIGHLIGHT_EXPECTED_BYTES[i])));
    return [
        {
            name: 'highlight-hue',
            pass: worst <= HIGHLIGHT_TOLERANCE_BYTES,
            detail: `bytes (${bytes.join(', ')}), expected (${HIGHLIGHT_EXPECTED_BYTES.join(', ')}) ±${HIGHLIGHT_TOLERANCE_BYTES}`,
        },
    ];
}
