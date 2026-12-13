/**
 * Runs in the page (imported through Vite by gpuCheck.ts): filters drawn by the real accumulate shader into the group
 * target and composited by the real composite shader. A group stretches the mean of its members with data, so a
 * missing member never darkens it; screen sums −ln(1 − W·s) over groups and the real resolve takes 1 − exp(−Σ / a),
 * so a missing group never darkens the rest. Luminance: a layer summed into its own target sets the resolved luma.
 */
import { initGpu } from '../../../packages/explorer/src/services/gpu/initGpu';
import { resolvePipeline } from '../../../packages/explorer/src/services/mosaicOverlay/gpu/pipelines';
import { FULLSCREEN_VERTICES } from '../../../packages/explorer/src/services/mosaicOverlay/mosaicOverlay.constants';
import { packDisplay } from '../../../packages/explorer/src/services/mosaicOverlay/utils/packDisplay';
import type { MosaicDisplay } from '../../../packages/explorer/src/@types/mosaic/MosaicDisplay';
import type { CompositeTexel } from '../@types/CompositeTexel';
import type { GpuCheckResult } from '../@types/GpuCheckResult';
import {
    CHECK_TARGET_PX,
    CHECK_TEXEL,
    GROUPS_CASES,
    GROUPS_DISPLAY,
    HALF_FLOAT_TOLERANCE,
    LUMINANCE_CASES,
    LUMINANCE_DISPLAY,
    NOISE_DRAW,
    READBACK_ROW_BYTES,
    SCREEN_CASES,
    SCREEN_DISPLAY,
} from '../gpuCheck.constants';
import { gpuBuffer } from './harness/gpuBuffer';
import { groupOnce } from './harness/groupOnce';
import { readTexture } from './harness/readTexture';

/** A chunk draw of `value` in `display`'s k-th layer's filter. */
const member = (display: MosaicDisplay, value: number, k: number) => ({
    values: [value, value, value, value],
    draw: { ...NOISE_DRAW, filter: display.layers[k].filter },
});

/** The real resolve over the pair and luminance target into an rgba32float target; its rgb at CHECK_TEXEL. */
async function resolvePair(
    device: GPUDevice,
    shown: MosaicDisplay,
    { pair, luminance }: CompositeTexel,
) {
    const pipeline = resolvePipeline(device, 'rgba32float');
    const target = device.createTexture({
        size: [CHECK_TARGET_PX, CHECK_TARGET_PX],
        format: 'rgba32float',
        usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
    });
    const { display } = packDisplay(shown, []);
    const encoder = device.createCommandEncoder();
    const pass = encoder.beginRenderPass({
        colorAttachments: [{ view: target.createView(), loadOp: 'clear', storeOp: 'store' }],
    });
    pass.setPipeline(pipeline);
    pass.setBindGroup(
        0,
        device.createBindGroup({
            layout: pipeline.getBindGroupLayout(0),
            entries: [
                {
                    binding: 0,
                    resource: { buffer: gpuBuffer(device, display, GPUBufferUsage.UNIFORM) },
                },
                { binding: 1, resource: pair[0].createView() },
                { binding: 2, resource: pair[1].createView() },
                { binding: 3, resource: luminance.createView() },
            ],
        }),
    );
    pass.draw(FULLSCREEN_VERTICES);
    pass.end();
    device.queue.submit([encoder.finish()]);
    const [tx, ty] = CHECK_TEXEL;
    const rows = new Float32Array(await readTexture(device, target));
    const at = (ty * READBACK_ROW_BYTES) / 4 + tx * 4;
    return Array.from(rows.subarray(at, at + 3));
}

/** Groups: composite rgb, alpha mean(W) = 1, softness 0.1 · mean(W). Screen, luminance: resolved sRGB. All against
 * hand values. */
export async function groupsCheck(): Promise<GpuCheckResult[]> {
    const { device } = await initGpu(document.createElement('canvas'));
    device.pushErrorScope('validation');
    const grouped: CompositeTexel[] = [];
    for (const { values } of GROUPS_CASES) {
        const members = values.map((v, k) => member(GROUPS_DISPLAY, v, k));
        grouped.push(await groupOnce(device, GROUPS_DISPLAY, [members]));
    }
    const screened: number[][] = [];
    for (const { values } of SCREEN_CASES) {
        const groups = values.map((v, k) => [member(SCREEN_DISPLAY, v, k)]);
        screened.push(
            await resolvePair(
                device,
                SCREEN_DISPLAY,
                await groupOnce(device, SCREEN_DISPLAY, groups),
            ),
        );
    }
    const lit: number[][] = [];
    for (const { values, amount } of LUMINANCE_CASES) {
        const shown = { ...LUMINANCE_DISPLAY, luminance: amount };
        const [colour, luminance] = values.map((v, k) => member(shown, v, k));
        lit.push(
            await resolvePair(
                device,
                shown,
                await groupOnce(device, shown, [[colour]], [luminance]),
            ),
        );
    }
    const error = await device.popErrorScope();
    if (error)
        return [...GROUPS_CASES, ...SCREEN_CASES, ...LUMINANCE_CASES].map(({ name }) => ({
            name,
            pass: false,
            detail: error.message,
        }));

    const off = (rgb: number[], expected: number) =>
        Math.max(...rgb.map((c) => Math.abs(c - expected)));
    const softness = GROUPS_DISPLAY.stretch.softness;
    return [
        ...GROUPS_CASES.map(({ name, expected }, k) => {
            const { rgba, softness: soft } = grouped[k];
            return {
                name,
                pass:
                    off(rgba.slice(0, 3), expected) <= HALF_FLOAT_TOLERANCE &&
                    Math.abs(rgba[3] - 1) <= HALF_FLOAT_TOLERANCE &&
                    Math.abs(soft - softness) <= HALF_FLOAT_TOLERANCE,
                detail: `rgba (${rgba.join(', ')}), softness ${soft}; expected rgb ${expected}, alpha 1, softness ${softness} ±${HALF_FLOAT_TOLERANCE}`,
            };
        }),
        ...SCREEN_CASES.map(({ name, expected }, k) => ({
            name,
            pass: off(screened[k], expected) <= HALF_FLOAT_TOLERANCE,
            detail: `resolved sRGB (${screened[k].join(', ')}), expected ${expected} ±${HALF_FLOAT_TOLERANCE}`,
        })),
        ...LUMINANCE_CASES.map(({ name, expected }, k) => ({
            name,
            pass: off(lit[k], expected) <= HALF_FLOAT_TOLERANCE,
            detail: `resolved sRGB (${lit[k].join(', ')}), expected ${expected} ±${HALF_FLOAT_TOLERANCE}`,
        })),
    ];
}
