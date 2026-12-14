import { GUTTER_PX, HISTOGRAM_ASINH_MAX } from '@roman-explorer/data/utils/levels/levels.constants';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import type { StretchStep } from '@roman-explorer/shared/@types/processingRecipe/steps/input/StretchStep';
import type { MosaicDisplay } from '../../@types/mosaic/display/MosaicDisplay';
import type { ClipSide } from '../../@types/overlay/histogram/ClipSide';
import type { OverlayScene } from '../../@types/overlay/OverlayScene';
import { IMAGING_FILTERS } from '../../utils/filters/filters.constants';
import { HISTOGRAM_LEVELS } from '../../utils/mosaic/histogram/histogram.constants';

/** Quads per mesh side: enough that a TAN-to-sphere chord stays under a pixel across one 600 px chunk. */
export const MESH_GRID = 8;

/** rgba16float's largest finite value: an accumulated sample past it is Infinity, and the resolve turns that into NaN. */
const HALF_FLOAT_MAX = 65504;
/** The brightest value the level histogram spans (sinh of its asinh ceiling, MJy/sr) stays finite at filterGain 1. */
export const MIN_SPREAD = Math.sinh(HISTOGRAM_ASINH_MAX) / HALF_FLOAT_MAX;
/** white - black floor (normalised units): the stretch divides by the span. */
export const MIN_STRETCH_SPAN = 1e-6;

/** The u32 words of the display row (layout: shaders/lib/display.wesl; mirrored in shaders/lib/constants.wesl). */
export const CURVE_CODES: Record<StretchStep['curve'], number> = { asinh: 0, linear: 1, log: 2 };
export const SOFTEN_CODES: Record<StretchStep['soften'], number> = { fixed: 0, noise: 1 };
export const COMBINE_CODES: Record<MosaicDisplay['combine'], number> = {
    lupton: 0,
    add: 1,
    screen: 2,
};
/** Rec. 709 luma of display-referred linear rgb: the luminance step sets it and keeps the chromaticity. */
export const LUMA: Vec3 = [0.2126, 0.7152, 0.0722];
export const COLORMAP_CODES: Record<NonNullable<MosaicDisplay['colormap']> | 'none', number> = {
    none: 0,
    afmhot: 1,
    grey: 2,
};

/** Uniform sizes in bytes (layouts: the .wesl declaring each struct). A draw's record sits at the dynamic-offset alignment WebGPU guarantees. */
export const VIEW_BYTES = 64;
export const DISPLAY_BYTES = 144;
export const BLUR_FRAME_BYTES = 32;
export const LAYER_RECORD_BYTES = 48;
export const GROUP_RECORD_BYTES = 16;
export const RECORD_STRIDE_BYTES = 256;
export const RECORD_STRIDE_FLOATS = RECORD_STRIDE_BYTES / 4;
/** Balance anchors are a storage array, packed tight; one per mixed filter, so never more than the imaging filters. */
export const ANCHOR_RECORD_BYTES = 48;
export const ANCHOR_RECORD_FLOATS = ANCHOR_RECORD_BYTES / 4;
export const ANCHOR_BUFFER_BYTES = IMAGING_FILTERS.length * ANCHOR_RECORD_BYTES;
/** The output histogram's storage words: three channels of one count per level, then the shadows and highlights clip counts. */
export const HISTOGRAM_WORDS = 3 * HISTOGRAM_LEVELS + 2;
export const HISTOGRAM_CLIP_WORDS: Record<ClipSide, number> = {
    shadows: 3 * HISTOGRAM_LEVELS,
    highlights: 3 * HISTOGRAM_LEVELS + 1,
};
/** The count pass's tile, px a side: one workgroup's shared bins cover it, so a flat screen merges one word per tile
 * into the global bins instead of one per pixel. A multiple of the 16 × 16 workgroup (histogram/compute.wesl). */
export const HISTOGRAM_TILE_PX = 64;
/** The least time between histogram readbacks: a chart reads well at 4 Hz, and each read is a copy, a map and a store put. */
export const READBACK_INTERVAL_MS = 250;
/** Draw records the layer buffer holds before it first grows (doubling). */
export const INITIAL_DRAW_CAPACITY = 64;

/** Summed with blend one/one on colour and alpha: every pass adds into its targets. */
const SUMMED: GPUBlendState = {
    color: { srcFactor: 'one', dstFactor: 'one' },
    alpha: { srcFactor: 'one', dstFactor: 'one' },
};
/** Accumulate's target, one colour group at a time: r Σn, g Σ1 over members with a finite sample, b Σsoftness. */
export const GROUP_TARGET: GPUColorTargetState = { format: 'rgba16float', blend: SUMMED };
/** Every group pass also sums its draws' luminance-weighted samples here (r Σ w·n, g Σ w, b Σ w·softness); the resolve
 * reads it, no composite. Alpha sums every draw's sat (the feathered core weight), which the chroma taps and the output read. */
export const LUMINANCE_TARGET = GROUP_TARGET;
/** The composite's pair, summed over groups: rgb the weighted group values (add: stretched) and alpha the weight, so the resolve
 * can divide by the weight; r16float Σ softness · mean(weight), which the resolve divides by alpha. */
export const COMPOSITE_TARGET: GPUColorTargetState = { format: 'rgba16float', blend: SUMMED };
export const SOFTNESS_TARGET: GPUColorTargetState = { format: 'r16float', blend: SUMMED };
/** A saturated core's sat (data px from the nearest saturated tap's centre): 1 out to SAT_FULL_PX, so a point inside a
 * core's footprint is wholly white, then a smoothstep to 0 at SAT_FEATHER_PX, the core's feathered edge. Half a pixel
 * past the gutter: a tap the chunk lacks never reaches its samples, so the feather matches across every chunk seam. */
export const SAT_FULL_PX = Math.SQRT1_2;
export const SAT_FEATHER_PX = GUTTER_PX + 0.5;
/** A sample's colour SNR cap (σ): far past any fade, small enough that a group's sum stays finite in half floats. */
export const CHROMA_SNR_CAP = 100;
/** Weakest-SNR target: r16float, blend min over the groups' mean colour SNR, cleared to CHROMA_SNR_CAP. */
export const WEAKEST_SNR_TARGET: GPUColorTargetState = {
    format: 'r16float',
    blend: {
        color: { operation: 'min', srcFactor: 'one', dstFactor: 'one' },
        alpha: { operation: 'min', srcFactor: 'one', dstFactor: 'one' },
    },
};
/** The resolve's target, unblended: display-linear rgb (combine, luminance, balance, chroma fade, gain) and alpha the
 * coverage fraction, 0 to 1: the share of the mix's colour weight that has data (0 = none, Aladin shows through). The
 * chroma fade greys rgb only; alpha is never faded. The output pass finishes it. Half floats, like the composite pair
 * upstream: nothing is lost here that the frame keeps. */
export const DISPLAY_TARGET: GPUColorTargetState = { format: 'rgba16float' };
/** The anchor pass's target: texel 0 the sky anchor's display-linear rgb, texel 1 the white's. Half floats, as the
 * composite pair the pixels it is compared with come through: rounding s and w costs ≤ 2.4e-4, under a tenth of an
 * 8-bit step at the sky, so full floats would buy nothing. */
export const ANCHOR_TARGET: GPUColorTargetState = { format: 'rgba16float' };
export const ANCHOR_TARGET_SIZE: Vec2 = [2, 1];
/** The base view's blur targets, unblended: r Σ g·w·ℓ, g Σ g·w (blur/contrastFragment.wesl). Filterable, so the output pass samples
 * the base bilinearly with the hardware. */
export const LOCAL_CONTRAST_TARGET: GPUColorTargetState = { format: 'rg16float' };
/** The output pass's sampler over the base, chroma and fill blurs: clamped, so the base's outermost texels stand past its edge. */
export const BLUR_SAMPLER: GPUSamplerDescriptor = {
    label: 'blur-sampler',
    magFilter: 'linear',
    minFilter: 'linear',
};
/** The chroma blur's targets, unblended: Σ g · the box mean of (rgb, Y) of the coverage-weighted display colour.
 * Filterable, so the output pass samples it bilinearly with the hardware. */
export const CHROMA_TARGET: GPUColorTargetState = { format: 'rgba16float' };
/** The chroma box passes' row: the screen px per coarse texel, padded to a uniform's 16 B. */
export const CHROMA_COARSE_BYTES = 16;
/** Mesh vertex buffers: location 0 the f32 offset from the anchor, location 1 the uv. */
export const MESH_VERTEX_BUFFERS: GPUVertexBufferLayout[] = [
    { arrayStride: 12, attributes: [{ shaderLocation: 0, offset: 0, format: 'float32x3' }] },
    { arrayStride: 8, attributes: [{ shaderLocation: 1, offset: 0, format: 'float32x2' }] },
];
/** The fullscreen passes' triangle (anchor, composite, resolve, blur, output). */
export const FULLSCREEN_VERTICES = 3;

export const OVERLAY_EMPTY_SCENE: OverlayScene = { cells: [] };
/** Until layersSaga sets the store's, which it does as the sky starts. */
export const OVERLAY_INITIAL_OPACITY = 1;
/** Laid over the sky where `OverlayHost.insertCanvas` puts it; input goes through to Aladin. */
export const OVERLAY_CANVAS_STYLE: Partial<CSSStyleDeclaration> = {
    position: 'absolute',
    left: '0',
    top: '0',
    pointerEvents: 'none',
};
