/**
 * Runs in the page (imported through Vite by gpuCheck.ts): the real accumulate shader over a 2x2 r32float
 * texture with one NaN tap, drawn to a 4x4 rgba32float target and read back.
 */
import { initGpu } from '../../../packages/explorer/src/services/gpu/initGpu';
import type { GpuCheckResult } from '../@types/GpuCheckResult';
import { accumulatePipeline } from './accumulatePipeline';
import { cornerOffsets } from './cornerOffsets';
import {
    ALL_NAN_TEXTURE,
    CHECK_DISPLAY_FLOATS,
    CHECK_DISPLAY_WORDS,
    CHECK_FOV_DEG,
    CHECK_LAYER,
    CHECK_TARGET_PX,
    CHECK_TEXEL,
    CHECK_TOLERANCE,
    CHECK_VIEW_BASIS,
    LAYER_STRIDE_BYTES,
    NAN_BILINEAR_TEXTURE,
    READBACK_ROW_BYTES,
} from '../gpuCheck.constants';

function buffer(
    device: GPUDevice,
    data: ArrayBufferView<ArrayBuffer>,
    usage: number,
    size = data.byteLength,
) {
    const b = device.createBuffer({ size, usage: usage | GPUBufferUsage.COPY_DST });
    device.queue.writeBuffer(b, 0, data);
    return b;
}

/** Draws the quad over a 2x2 texture of `values`; returns the target's rgba rows, each READBACK_ROW_BYTES long. */
async function accumulateOnce(
    device: GPUDevice,
    pipeline: GPURenderPipeline,
    values: number[],
): Promise<Float32Array> {
    const px = CHECK_TARGET_PX;
    const view = new Float32Array([
        ...CHECK_VIEW_BASIS,
        (CHECK_FOV_DEG * Math.PI) / 180,
        0,
        px,
        px,
    ]);
    const display = new ArrayBuffer(32);
    new Uint32Array(display, 0, 3).set(CHECK_DISPLAY_WORDS);
    new Float32Array(display, 12, 5).set(CHECK_DISPLAY_FLOATS);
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
            { binding: 0, resource: { buffer: buffer(device, view, GPUBufferUsage.UNIFORM) } },
            {
                binding: 1,
                resource: {
                    buffer: buffer(device, new Uint8Array(display), GPUBufferUsage.UNIFORM),
                },
            },
        ],
    });
    const layer = buffer(
        device,
        new Float32Array(CHECK_LAYER),
        GPUBufferUsage.UNIFORM,
        LAYER_STRIDE_BYTES,
    );
    const draw = device.createBindGroup({
        layout: pipeline.getBindGroupLayout(1),
        entries: [
            { binding: 0, resource: { buffer: layer, size: CHECK_LAYER.length * 4 } },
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
        buffer(device, cornerOffsets((CHECK_FOV_DEG * Math.PI) / 180), GPUBufferUsage.VERTEX),
    );
    pass.setVertexBuffer(
        1,
        buffer(device, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), GPUBufferUsage.VERTEX),
    );
    pass.setIndexBuffer(
        buffer(device, new Uint32Array([0, 1, 2, 1, 3, 2]), GPUBufferUsage.INDEX),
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

/** The two checks; a WGSL compile or validation error fails both with its message. */
export async function nanBilinearCheck(): Promise<GpuCheckResult[]> {
    const { device } = await initGpu(document.createElement('canvas'));
    device.pushErrorScope('validation');
    const pipeline = accumulatePipeline(device);
    const mixed = await accumulateOnce(device, pipeline, NAN_BILINEAR_TEXTURE);
    const empty = await accumulateOnce(device, pipeline, ALL_NAN_TEXTURE);
    const error = await device.popErrorScope();
    if (error)
        return ['nan-bilinear', 'nan-all-transparent'].map((name) => ({
            name,
            pass: false,
            detail: error.message,
        }));

    // Expected: bilinear weights at the texel's uv over the taps, the NaN tap (1, 0) dropped and the rest renormalised.
    const [tx, ty] = CHECK_TEXEL;
    // uv = (texel + 0.5) / 4; p = uv * 2 - 0.5 lies in [0, 1) here, so p is the bilinear fraction itself.
    const fx = ((tx + 0.5) / CHECK_TARGET_PX) * 2 - 0.5;
    const fy = ((ty + 0.5) / CHECK_TARGET_PX) * 2 - 0.5;
    const taps = NAN_BILINEAR_TEXTURE.map((v, i) => ({
        v,
        w: (i & 1 ? fx : 1 - fx) * (i & 2 ? fy : 1 - fy),
    }));
    const finite = taps.filter((t) => Number.isFinite(t.v));
    const expected =
        finite.reduce((s, t) => s + t.w * t.v, 0) / finite.reduce((s, t) => s + t.w, 0);
    const at = (ty * READBACK_ROW_BYTES) / 4 + tx * 4;
    const [r, g, b, a] = mixed.subarray(at, at + 4);
    const worst = Math.max(...[r, g, b].map((c) => Math.abs(c - expected)));
    const alphas = empty.filter(
        (_, i) => i % 4 === 3 && i % (READBACK_ROW_BYTES / 4) < CHECK_TARGET_PX * 4,
    );
    return [
        {
            name: 'nan-bilinear',
            pass: worst <= CHECK_TOLERANCE && a === 1,
            detail: `texel (${tx}, ${ty}) = (${r}, ${g}, ${b}, ${a}), expected ${expected} in rgb and 1 in alpha`,
        },
        {
            name: 'nan-all-transparent',
            pass: alphas.every((x) => x === 0),
            detail: `alpha over a texture of four NaN: ${[...alphas].join(', ')}`,
        },
    ];
}
