import {
    CROP_PX,
    HISTOGRAM_ASINH_MAX,
    SOURCE_PX,
} from '@roman-explorer/data/utils/levels/levels.constants';
import type { Vec4 } from '@roman-explorer/shared/@types/math/Vec4';
import type { StretchStep } from '@roman-explorer/shared/@types/recipe/StretchStep';
import type { MosaicDisplay } from '../../@types/mosaic/MosaicDisplay';
import type { OverlayScene } from '../../@types/overlay/OverlayScene';

/** Quads per mesh side: enough that a TAN-to-sphere chord stays under a pixel across one 600 px chunk. */
export const MESH_GRID = 8;

/** A preview PNG shows the full 5000 px cell, of which the float levels keep only the core. */
export const PREVIEW_CORE_INSET = CROP_PX / SOURCE_PX;

/** A MAST preview is its own coadd stretched linearly from this percentile (0) to the next (1). */
export const PREVIEW_LOW_PERCENT = 2;
export const PREVIEW_HIGH_PERCENT = 98;
/**
 * A preview's spread until its coadd's manifest arrives (`previewLevels` then derives it per cell; its sky is its
 * own median, `GreyImage.sky`): the float normalisation p50 -> 0, p99.5 -> 1 on MAST's p2 -> 0, p98 -> 1 scale,
 * SPREAD = (p99.5 - p50) / (p98 - p2). A preview is clipped at p98, so p99.5 cannot be measured from it. Measured
 * once with `histogramPercentile` on NGC 2862 F158's level-2 histogram (r01020_p_v04003001005001_142p27x59y40_f158),
 * MJy/sr: p2 0.33854, p50 0.35545, p98 0.56621, p99.5 1.95671.
 */
export const PREVIEW_SPREAD = 7.0332;

/** rgba16float's largest finite value: an accumulated sample past it is Infinity, and the resolve turns that into NaN. */
const HALF_FLOAT_MAX = 65504;
/** The brightest value the level histogram spans (sinh of its asinh ceiling, MJy/sr) stays finite at filterGain 1. */
export const MIN_SPREAD = Math.sinh(HISTOGRAM_ASINH_MAX) / HALF_FLOAT_MAX;
/** Per-filter gain floor: accumulate divides by it to find a saturated pixel's raw value, so 0 would draw a hole. */
export const MIN_FILTER_GAIN = 1e-3;
/** white - black floor (normalised units): the stretch divides by the span. */
export const MIN_STRETCH_SPAN = 1e-6;

/** The u32 words of the display row (overlayShaders.constants holds the layout). */
export const CURVE_CODES: Record<StretchStep['curve'], number> = { asinh: 0, linear: 1, log: 2 };
export const SOFTEN_CODES: Record<StretchStep['soften'], number> = { fixed: 0, noise: 1 };
export const COMBINE_CODES: Record<MosaicDisplay['combine'], number> = { lupton: 0, add: 1 };
export const COLORMAP_CODES: Record<NonNullable<MosaicDisplay['colormap']> | 'none', number> = {
    none: 0,
    afmhot: 1,
    grey: 2,
};

/** Uniform sizes in bytes (overlayShaders.constants). A draw's record sits at the dynamic-offset alignment WebGPU guarantees. */
export const VIEW_BYTES = 64;
export const DISPLAY_BYTES = 48;
export const LAYER_RECORD_BYTES = 64;
export const LAYER_STRIDE_BYTES = 256;
export const LAYER_STRIDE_FLOATS = LAYER_STRIDE_BYTES / 4;
/** Draw records the layer buffer holds before it first grows (doubling). */
export const INITIAL_DRAW_CAPACITY = 64;

/** Accumulate target: summed with blend one/one on colour and alpha, so the resolve can divide by the weight. */
export const ACCUMULATE_TARGET: GPUColorTargetState = {
    format: 'rgba16float',
    blend: {
        color: { srcFactor: 'one', dstFactor: 'one' },
        alpha: { srcFactor: 'one', dstFactor: 'one' },
    },
};
/** Accumulate's second target, summed like the first: Σ softness · mean(weight), which the resolve divides by alpha. */
export const SOFTNESS_TARGET: GPUColorTargetState = {
    format: 'r16float',
    blend: {
        color: { srcFactor: 'one', dstFactor: 'one' },
        alpha: { srcFactor: 'one', dstFactor: 'one' },
    },
};
/** A preview's coreRect: it binds the 1×1 NaN σ texture, so any rect samples no σ. */
export const PREVIEW_CORE_RECT: Vec4 = [0, 0, 1, 1];
/** Mesh vertex buffers: location 0 the f32 offset from the anchor, location 1 the uv. */
export const MESH_VERTEX_BUFFERS: GPUVertexBufferLayout[] = [
    { arrayStride: 12, attributes: [{ shaderLocation: 0, offset: 0, format: 'float32x3' }] },
    { arrayStride: 8, attributes: [{ shaderLocation: 1, offset: 0, format: 'float32x2' }] },
];
/** The resolve's fullscreen triangle. */
export const RESOLVE_VERTICES = 3;

export const OVERLAY_EMPTY_SCENE: OverlayScene = { cells: [] };
/** Laid over the sky where `OverlayHost.insertCanvas` puts it; input goes through to Aladin. */
export const OVERLAY_CANVAS_STYLE: Partial<CSSStyleDeclaration> = {
    position: 'absolute',
    left: '0',
    top: '0',
    pointerEvents: 'none',
};
