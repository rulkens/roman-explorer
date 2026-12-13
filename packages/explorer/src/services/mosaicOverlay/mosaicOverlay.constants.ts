import {
    CROP_PX,
    HISTOGRAM_ASINH_MAX,
    SOURCE_PX,
} from '@roman-explorer/data/utils/levels/levels.constants';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import type { StretchStep } from '@roman-explorer/shared/@types/processingRecipe/steps/StretchStep';
import type { MosaicDisplay } from '../../@types/mosaic/MosaicDisplay';
import type { OverlayScene } from '../../@types/overlay/OverlayScene';
import { IMAGING_FILTERS } from '../../utils/filters/filters.constants';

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
export const COMBINE_CODES: Record<MosaicDisplay['combine'], number> = {
    lupton: 0,
    add: 1,
    screen: 2,
};
/** Screen's cap on W · s before −ln(1 − x): 1 would be +Infinity, which the half-float pair cannot sum. */
export const SCREEN_MAX = 0.999;
/** Rec. 709 luma of display-referred linear rgb: the luminance step sets it and keeps the chromaticity. */
export const LUMA: Vec3 = [0.2126, 0.7152, 0.0722];
/** Below this luma a pixel has no chromaticity to keep, so the luminance step draws it grey. */
export const LUMA_MIN = 1e-5;
/** OKLab L the tone step's contrast pivots about: mid-grey, so contrast never moves the middle. */
export const CONTRAST_PIVOT = 0.5;
/** OKLab chroma at which vibrance stops lifting: just past sRGB's most saturated primary (blue, C 0.313). */
export const CHROMA_MAX = 0.33;
export const COLORMAP_CODES: Record<NonNullable<MosaicDisplay['colormap']> | 'none', number> = {
    none: 0,
    afmhot: 1,
    grey: 2,
};

/** Uniform sizes in bytes (overlayShaders.constants). A draw's record sits at the dynamic-offset alignment WebGPU guarantees. */
export const VIEW_BYTES = 64;
export const DISPLAY_BYTES = 144;
export const LOCAL_CONTRAST_BYTES = 32;
export const LAYER_RECORD_BYTES = 48;
export const GROUP_RECORD_BYTES = 16;
export const RECORD_STRIDE_BYTES = 256;
export const RECORD_STRIDE_FLOATS = RECORD_STRIDE_BYTES / 4;
/** Balance anchors are a storage array, packed tight; one per mixed filter, so never more than the imaging filters. */
export const ANCHOR_RECORD_BYTES = 32;
export const ANCHOR_RECORD_FLOATS = ANCHOR_RECORD_BYTES / 4;
export const ANCHOR_BUFFER_BYTES = IMAGING_FILTERS.length * ANCHOR_RECORD_BYTES;
/** An Anchor record's group for the luminance filter, which takes no colour group. */
export const LUMINANCE_GROUP_CODE = -1;
/** Draw records the layer buffer holds before it first grows (doubling). */
export const INITIAL_DRAW_CAPACITY = 64;

/** Summed with blend one/one on colour and alpha: every pass adds into its targets. */
const SUMMED: GPUBlendState = {
    color: { srcFactor: 'one', dstFactor: 'one' },
    alpha: { srcFactor: 'one', dstFactor: 'one' },
};
/** Accumulate's target, one colour group at a time: r Σn, g Σ1 over members with a finite sample, b Σsoftness. */
export const GROUP_TARGET: GPUColorTargetState = { format: 'rgba16float', blend: SUMMED };
/** The luminance filter sums as a colour group does, into its own texture; the resolve reads it, no composite. */
export const LUMINANCE_TARGET = GROUP_TARGET;
/** The composite's pair, summed over groups: rgb the weighted group values (add: stretched) and alpha the weight, so the resolve
 * can divide by the weight; r16float Σ softness · mean(weight), which the resolve divides by alpha. */
export const COMPOSITE_TARGET: GPUColorTargetState = { format: 'rgba16float', blend: SUMMED };
export const SOFTNESS_TARGET: GPUColorTargetState = { format: 'r16float', blend: SUMMED };
/** The resolve's target, unblended: display-linear rgb (combine, luminance, balance, gain) and alpha the coverage, 0 or 1; the
 * output pass finishes it. Half floats, like the composite pair upstream: nothing is lost here that the frame keeps. */
export const DISPLAY_TARGET: GPUColorTargetState = { format: 'rgba16float' };
/** The anchor pass's target: texel 0 the sky anchor's display-linear rgb, texel 1 the white's. Half floats, as the
 * composite pair the pixels it is compared with come through: rounding s and w costs ≤ 2.4e-4, under a tenth of an
 * 8-bit step at the sky, so full floats would buy nothing. */
export const ANCHOR_TARGET: GPUColorTargetState = { format: 'rgba16float' };
export const ANCHOR_TARGET_SIZE: Vec2 = [2, 1];
/** The base view's blur targets, unblended: r Σ g·w·ℓ, g Σ g·w (contrast.wgsl). Filterable, so the output pass samples
 * the base bilinearly with the hardware. */
export const LOCAL_CONTRAST_TARGET: GPUColorTargetState = { format: 'rg16float' };
/** The output pass's sampler over the blurred base: clamped, so the base's outermost texels stand past its edge. */
export const LOCAL_CONTRAST_SAMPLER: GPUSamplerDescriptor = {
    magFilter: 'linear',
    minFilter: 'linear',
};
/** Mesh vertex buffers: location 0 the f32 offset from the anchor, location 1 the uv. */
export const MESH_VERTEX_BUFFERS: GPUVertexBufferLayout[] = [
    { arrayStride: 12, attributes: [{ shaderLocation: 0, offset: 0, format: 'float32x3' }] },
    { arrayStride: 8, attributes: [{ shaderLocation: 1, offset: 0, format: 'float32x2' }] },
];
/** The fullscreen passes' triangle (anchor, composite, resolve, blur, output). */
export const FULLSCREEN_VERTICES = 3;

export const OVERLAY_EMPTY_SCENE: OverlayScene = { cells: [] };
/** Laid over the sky where `OverlayHost.insertCanvas` puts it; input goes through to Aladin. */
export const OVERLAY_CANVAS_STYLE: Partial<CSSStyleDeclaration> = {
    position: 'absolute',
    left: '0',
    top: '0',
    pointerEvents: 'none',
};
