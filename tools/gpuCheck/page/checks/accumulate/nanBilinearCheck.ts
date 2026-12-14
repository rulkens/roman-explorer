/**
 * Runs in the page (imported through Vite by gpuCheck.ts): the real accumulate shader over a level chunk whose 2x2
 * core holds one NaN (no data) or +Infinity (saturated) tap, drawn to a 4x4 rgba32float target and read back:
 * r the normalised sample, g 1 where it is finite (the composite averages and discards by it). The f16 case
 * uploads its bits as a level chunk's r16float, so the chunk path's NaN and +Infinity reach the shader too.
 */
import { initGpu } from '../../../../../packages/explorer/src/services/gpu/initGpu';
import { accumulatePipeline } from '../../../../../packages/explorer/src/services/mosaicOverlay/gpu/pipelines';
import type { GpuCheckResult } from '../../../@types/GpuCheckResult';
import { accumulateOnce } from '../../harness/accumulateOnce';
import { readTexture } from '../../harness/readTexture';
import {
    ALL_NAN_TEXTURE,
    CHECK_DISPLAY,
    CHECK_DRAW,
    CHECK_TARGET_PX,
    CHECK_TEXEL,
    CHECK_TOLERANCE,
    F16_NAN_BITS,
    NAN_BILINEAR_F16_BITS,
    NAN_BILINEAR_F16_VALUES,
    NAN_BILINEAR_TEXTURE,
    READBACK_ROW_BYTES,
    SATURATED_TEXTURE,
} from '../../../gpuCheck.constants';

/** The 2x2 `core` ringed by a `ring` gutter, row-major 4x4: the quad's uv then spans the core alone, as in a chunk. */
function withGutter([a, b, c, d]: number[], ring: number): number[] {
    const r = ring;
    return [r, r, r, r, r, a, b, r, r, c, d, r, r, r, r, r];
}

/** The chunk draw over a texture (f16 bits: r16float); the rgba rows read back. */
async function accumulateChunk(
    device: GPUDevice,
    pipeline: GPURenderPipeline,
    values: number[] | Uint16Array,
): Promise<Float32Array> {
    const target = device.createTexture({
        size: [CHECK_TARGET_PX, CHECK_TARGET_PX],
        format: 'rgba32float',
        usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
    });
    const check = {
        display: CHECK_DISPLAY,
        members: [{ values, draw: CHECK_DRAW }],
    };
    accumulateOnce(device, pipeline, check, target);
    return new Float32Array(await readTexture(device, target));
}

/**
 * The normalised sample at CHECK_TEXEL: bilinear weights at its uv over the core's taps, NaN taps dropped and the
 * rest renormalised, an +Infinity tap read as the raw value that normalises to the stretch's white (the layer's
 * sky and spread, gain 1).
 */
function expectedSample(values: number[]): number {
    const [tx, ty] = CHECK_TEXEL;
    const { sky, spread } = CHECK_DISPLAY.layers[0];
    // uv = (texel + 0.5) / 4; p = uv * 2 - 0.5 over the core lies in [0, 1) here, so p is the bilinear fraction itself.
    const fx = ((tx + 0.5) / CHECK_TARGET_PX) * 2 - 0.5;
    const fy = ((ty + 0.5) / CHECK_TARGET_PX) * 2 - 0.5;
    const white = sky + CHECK_DISPLAY.stretch.white * spread;
    const taps = values
        .map((v, i) => ({
            v: v === Infinity ? white : v,
            w: (i & 1 ? fx : 1 - fx) * (i & 2 ? fy : 1 - fy),
        }))
        .filter((t) => Number.isFinite(t.v));
    const mean = taps.reduce((s, t) => s + t.w * t.v, 0) / taps.reduce((s, t) => s + t.w, 0);
    return (mean - sky) / spread;
}

/** The sample at CHECK_TEXEL against `expectedSample`, r within CHECK_TOLERANCE and g (counted) 1. */
function sampleResult(name: string, rows: Float32Array, values: number[]): GpuCheckResult {
    const [tx, ty] = CHECK_TEXEL;
    const expected = expectedSample(values);
    const at = (ty * READBACK_ROW_BYTES) / 4 + tx * 4;
    const [r, g] = rows.subarray(at, at + 2);
    return {
        name,
        pass: Math.abs(r - expected) <= CHECK_TOLERANCE && g === 1,
        detail: `texel (${tx}, ${ty}) = (${r}, ${g}), expected ${expected} in r and 1 in g`,
    };
}

/** The four checks; a WGSL compile or validation error fails all with its message. */
export async function nanBilinearCheck(): Promise<GpuCheckResult[]> {
    const { device } = await initGpu(document.createElement('canvas'));
    device.pushErrorScope('validation');
    const pipeline = accumulatePipeline(device, { format: 'rgba32float' });
    const run = (core: number[]) => accumulateChunk(device, pipeline, withGutter(core, NaN));
    const mixed = await run(NAN_BILINEAR_TEXTURE);
    const empty = await run(ALL_NAN_TEXTURE);
    const saturated = await run(SATURATED_TEXTURE);
    const half = await accumulateChunk(
        device,
        pipeline,
        new Uint16Array(withGutter(NAN_BILINEAR_F16_BITS, F16_NAN_BITS)),
    );
    const error = await device.popErrorScope();
    if (error)
        return ['nan-bilinear', 'nan-all-transparent', 'inf-white', 'nan-bilinear-f16'].map(
            (name) => ({
                name,
                pass: false,
                detail: error.message,
            }),
        );

    const counts = empty.filter(
        (_, i) => i % 4 === 1 && i % (READBACK_ROW_BYTES / 4) < CHECK_TARGET_PX * 4,
    );
    return [
        sampleResult('nan-bilinear', mixed, NAN_BILINEAR_TEXTURE),
        {
            name: 'nan-all-transparent',
            pass: counts.every((x) => x === 0),
            detail: `count (g) over a texture of four NaN: ${[...counts].join(', ')}`,
        },
        sampleResult('inf-white', saturated, SATURATED_TEXTURE),
        sampleResult('nan-bilinear-f16', half, NAN_BILINEAR_F16_VALUES),
    ];
}
