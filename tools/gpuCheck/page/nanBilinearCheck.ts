/**
 * Runs in the page (imported through Vite by gpuCheck.ts): the real accumulate shader over a 2x2 r32float
 * texture with one NaN (no data) or +Infinity (saturated) tap, drawn to a 4x4 rgba32float target and read back.
 */
import { DEG } from '@roman-explorer/data/skycells.constants';
import { initGpu } from '../../../packages/explorer/src/services/gpu/initGpu';
import { accumulatePipeline } from '../../../packages/explorer/src/services/mosaicOverlay/gpu/pipelines';
import {
    LAYER_RECORD_BYTES,
    PREVIEW_SPREAD,
} from '../../../packages/explorer/src/services/mosaicOverlay/mosaicOverlay.constants';
import { packDisplay } from '../../../packages/explorer/src/services/mosaicOverlay/utils/packDisplay';
import { packView } from '../../../packages/explorer/src/services/mosaicOverlay/utils/packView';
import { viewBasis } from '../../../packages/explorer/src/services/mosaicOverlay/utils/viewBasis';
import type { GpuCheckResult } from '../@types/GpuCheckResult';
import { cornerOffsets } from './cornerOffsets';
import { gpuBuffer } from './gpuBuffer';
import {
    ALL_NAN_TEXTURE,
    CHECK_DISPLAY,
    CHECK_DRAW,
    CHECK_PREVIEW_SKY,
    CHECK_TARGET_PX,
    CHECK_TEXEL,
    CHECK_TOLERANCE,
    CHECK_VIEW,
    NAN_BILINEAR_TEXTURE,
    READBACK_ROW_BYTES,
    SATURATED_TEXTURE,
} from '../gpuCheck.constants';

/** Draws the quad over a 2x2 texture of `values`; returns the target's rgba rows, each READBACK_ROW_BYTES long. */
async function accumulateOnce(
    device: GPUDevice,
    pipeline: GPURenderPipeline,
    values: number[],
): Promise<Float32Array> {
    const px = CHECK_TARGET_PX;
    const view = packView(viewBasis(CHECK_VIEW.centre, CHECK_VIEW.rotationDeg), CHECK_VIEW);
    const { display, layers } = packDisplay(CHECK_DISPLAY, [CHECK_DRAW]);
    const texture = device.createTexture({
        size: [2, 2],
        format: 'r32float',
        usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
    });
    device.queue.writeTexture({ texture }, new Float32Array(values), { bytesPerRow: 8 }, [2, 2]);
    const target = device.createTexture({
        size: [px, px],
        format: 'rgba32float',
        usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
    });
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
        ],
    });
    const readback = device.createBuffer({
        size: READBACK_ROW_BYTES * px,
        usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST,
    });
    const encoder = device.createCommandEncoder();
    const pass = encoder.beginRenderPass({
        colorAttachments: [
            {
                view: target.createView(),
                loadOp: 'clear',
                storeOp: 'store',
                clearValue: [0, 0, 0, 0],
            },
        ],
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
    encoder.copyTextureToBuffer(
        { texture: target },
        { buffer: readback, bytesPerRow: READBACK_ROW_BYTES },
        [px, px],
    );
    device.queue.submit([encoder.finish()]);
    await readback.mapAsync(GPUMapMode.READ);
    const rows = new Float32Array(readback.getMappedRange().slice(0));
    readback.unmap();
    return rows;
}

/**
 * The normalised sample at CHECK_TEXEL: bilinear weights at its uv over the taps, NaN taps dropped and the rest
 * renormalised, an +Infinity tap read as the raw value that normalises to the stretch's white (the preview
 * normalisation packDisplay gave the draw, layer gain 1).
 */
function expectedSample(values: number[]): number {
    const [tx, ty] = CHECK_TEXEL;
    // uv = (texel + 0.5) / 4; p = uv * 2 - 0.5 lies in [0, 1) here, so p is the bilinear fraction itself.
    const fx = ((tx + 0.5) / CHECK_TARGET_PX) * 2 - 0.5;
    const fy = ((ty + 0.5) / CHECK_TARGET_PX) * 2 - 0.5;
    const white = CHECK_PREVIEW_SKY + CHECK_DISPLAY.stretch.white * PREVIEW_SPREAD;
    const taps = values
        .map((v, i) => ({
            v: v === Infinity ? white : v,
            w: (i & 1 ? fx : 1 - fx) * (i & 2 ? fy : 1 - fy),
        }))
        .filter((t) => Number.isFinite(t.v));
    const mean = taps.reduce((s, t) => s + t.w * t.v, 0) / taps.reduce((s, t) => s + t.w, 0);
    return (mean - CHECK_PREVIEW_SKY) / PREVIEW_SPREAD;
}

/** The sample at CHECK_TEXEL against `expectedSample`, rgb within CHECK_TOLERANCE and alpha 1. */
function sampleResult(name: string, rows: Float32Array, values: number[]): GpuCheckResult {
    const [tx, ty] = CHECK_TEXEL;
    const expected = expectedSample(values);
    const at = (ty * READBACK_ROW_BYTES) / 4 + tx * 4;
    const [r, g, b, a] = rows.subarray(at, at + 4);
    const worst = Math.max(...[r, g, b].map((c) => Math.abs(c - expected)));
    return {
        name,
        pass: worst <= CHECK_TOLERANCE && a === 1,
        detail: `texel (${tx}, ${ty}) = (${r}, ${g}, ${b}, ${a}), expected ${expected} in rgb and 1 in alpha`,
    };
}

/** The three checks; a WGSL compile or validation error fails all with its message. */
export async function nanBilinearCheck(): Promise<GpuCheckResult[]> {
    const { device } = await initGpu(document.createElement('canvas'));
    device.pushErrorScope('validation');
    const pipeline = accumulatePipeline(device, { format: 'rgba32float' });
    const mixed = await accumulateOnce(device, pipeline, NAN_BILINEAR_TEXTURE);
    const empty = await accumulateOnce(device, pipeline, ALL_NAN_TEXTURE);
    const saturated = await accumulateOnce(device, pipeline, SATURATED_TEXTURE);
    const error = await device.popErrorScope();
    if (error)
        return ['nan-bilinear', 'nan-all-transparent', 'inf-white'].map((name) => ({
            name,
            pass: false,
            detail: error.message,
        }));

    const alphas = empty.filter(
        (_, i) => i % 4 === 3 && i % (READBACK_ROW_BYTES / 4) < CHECK_TARGET_PX * 4,
    );
    return [
        sampleResult('nan-bilinear', mixed, NAN_BILINEAR_TEXTURE),
        {
            name: 'nan-all-transparent',
            pass: alphas.every((x) => x === 0),
            detail: `alpha over a texture of four NaN: ${[...alphas].join(', ')}`,
        },
        sampleResult('inf-white', saturated, SATURATED_TEXTURE),
    ];
}
