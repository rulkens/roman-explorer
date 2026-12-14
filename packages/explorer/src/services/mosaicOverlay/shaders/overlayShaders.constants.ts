/**
 * Byte-layout contract: the WGSL of the overlay's passes and the uniforms `packView`/`packDisplay`/`packBlurFrame` write.
 * View, accumulate g0 b0 (64 B): m mat3x3f @0 (three columns, each padded to 16 B), p vec4f @48.
 * Display, accumulate g0 b1 = composite g0 b0 = resolve g0 b0 = output g0 b0 = anchor g0 b0 (144 B): curve u32 @0 (0 asinh, 1 linear, 2 log),
 *   combine u32 @4 (0 lupton, 1 add, 2 screen), colormap u32 @8 (0 none, 1 afmhot, 2 grey), black @12, white @16, softness @20,
 *   gain @24, opacity @28, soften u32 @32 (0 fixed, 1 noise), noiseSigmas @36, fade u32 @40 (0 off, 1 on), fadeK @44,
 *   lumAmount @48 (0 = no luminance step), curveY vec4f @64 and curveY4 @96 (the tone knots' output L),
 *   curveM vec4f @80 and curveM4 @100 (their slopes), toneContrast @104, saturation @108, vibrance @112, balanceOn @116 (0 off, 1 on),
 *   contrastCompress @120, contrastKnee @124, contrastDetail @128 (identity: 0, any, 1), chromaFade @132 (0 = off), padded to 144 B.
 * Layer, accumulate g1 b0, dynamic offset at a 256 B stride (48 B): anchor vec3f @0, luminance @12 (the layer's
 *   weight in the luminance target, 0 = none), background vec3f
 *   @16 (constant, d/du, d/dv over the chunk's interior uv, MJy/sr), sky @28, spread @32, filterGain @36,
 *   stretchSigma @40 and fadeSigma @44 (the filter's pooled σ at level 0 and at the drawn level, over the spread;
 *   NaN = none). Accumulate g1 b1: the r16float
 *   chunk values, 'unfilterable-float'; g1 b2: the r8uint chunk mask, laid out like the values. Targets: the group
 *   target, rgba16float r Σn, g Σ1 (finite members), b Σsoftness, a Σ colour SNR (each capped at ±CHROMA_SNR_CAP);
 *   the luminance target, r g b the same sums times each layer's luminance weight w, a Σ sat (every draw's).
 * Group, composite g1 b0, dynamic offset at a 256 B stride (16 B): weight vec3f @0. Composite g0 b1: the group target.
 * Composite targets = resolve g0 b1, g0 b2: rgba16float (weighted rgb, screen: Σ −ln(1 − weighted rgb); alpha the
 *   weight), r16float Σ softness · mean(weight); weakest-SNR target = resolve g0 b5: r16float, blend min over the
 *   groups' mean SNR, cleared to CHROMA_SNR_CAP.
 * Luminance target = resolve g0 b3 (rgb read) = output g0 b9 and chroma box-across g0 b2 (a read, the main view's):
 *   rgba16float r Σ w·n, g Σ w, b Σ w·softness, a Σ sat (sampleFinite's feathered core weight); every group pass sums into it.
 * Anchor, anchor g0 b1, a storage array at a 48 B stride: weight vec3f @0 (its group's), group i32 @12, sky @16,
 *   low @20, spread @24, stretchSigma @28, luminance @32 (its layer's weight). Anchor target = resolve g0 b4: rgba16float
 *   2×1, the sky anchor's display-linear rgb at x 0, the white's at x 1.
 * Display target = output g0 b1 (the main view's) = contrast-across g0 b1 (the base view's): rgba16float,
 *   display-linear rgb (combine, luminance, balance, chroma fade, gain), alpha the coverage: the share of the mix's
 *   colour weight with data (0 = none).
 * BlurFrame, blur g0 b0 (32 B): uvScale vec2f @0, uvOffset vec2f @8, sigmaPx @16; local contrast's row = output g0 b2.
 *   Across sources from g0 b1; across target = down g0 b1. Local contrast's down target = output g0 b3 (sampled
 *   through g0 b4): rg16float r Σ g·w·ℓ, g Σ g·w. Chroma's row = output g0 b5, the fill's g0 b7; each box-across (g0 b0 a 16 B
 *   row, x the screen px per texel; b1 the display target; b2 the luminance target) writes a ⌈W/f⌉ × H strip, its
 *   box-down (b0 the row, b1 the strip) the target its across reads and its down rewrites = output g0 b6 and g0 b8 (sampled through g0 b4): rgba16float Σ g·mean(w·(rgb, Y)), w the
 *   confidence × (1 − min(sat, 1)).
 * Vertex buffers: location 0 mesh offset float32x3, location 1 uv float32x2. `?raw`, not WESL: the same flat string with no plugin or dependency.
 */
import { GUTTER_PX } from '@roman-explorer/data/utils/levels/levels.constants';
import { MASK_SATURATED } from '@roman-explorer/data/utils/source/source.constants';
import { BALANCE_MIN_SPAN, LOCAL_CONTRAST_FLOOR } from '../../../utils/display/display.constants';
import {
    COVERAGE_FULL,
    COVERAGE_LOW,
    LOCAL_CONTRAST_PAD_SIGMAS,
} from '../../../utils/display/frame/frame.constants';
import {
    CHROMA_MAX,
    CHROMA_SNR_CAP,
    CONTRAST_PIVOT,
    CORE_WHITE_LUMA_HIGH,
    CORE_WHITE_LUMA_LOW,
    LUMA,
    LUMA_MIN,
    SAT_FEATHER_PX,
    SAT_FULL_PX,
    SCREEN_MAX,
} from '../mosaicOverlay.constants';
import accumulate from './accumulate.wesl?raw';
import anchor from './anchor.wesl?raw';
import blur from './blur/blur.wesl?raw';
import chroma from './blur/chroma.wesl?raw';
import contrast from './blur/contrast.wesl?raw';
import texelTap from './blur/texelTap.wesl?raw';
import composite from './composite.wesl?raw';
import finish from './finish.wesl?raw';
import fullscreen from './fullscreen.wesl?raw';
import output from './output.wesl?raw';
import pixel from './pixel.wesl?raw';
import projection from './lib/projection.wesl?raw';
import resolve from './resolve.wesl?raw';
import sampling from './lib/sampling.wesl?raw';

// The passes share the pixel math and its structs, so every module carries it with the names it reads: WGSL
// resolves every identifier in every function, called or not.
const PIXEL_WGSL = [
    `const MASK_SATURATED: u32 = ${MASK_SATURATED}u;`,
    `const SAT_FULL_PX: f32 = ${SAT_FULL_PX};`,
    `const SAT_FEATHER_PX: f32 = ${SAT_FEATHER_PX};`,
    sampling,
    `const SCREEN_MAX = ${SCREEN_MAX};`,
    `const LUMA = vec3f(${LUMA.join(', ')});`,
    `const LUMA_MIN = ${LUMA_MIN};`,
    `const LOCAL_CONTRAST_FLOOR: f32 = ${LOCAL_CONTRAST_FLOOR};`,
    `const COVERAGE_LOW: f32 = ${COVERAGE_LOW};`,
    `const COVERAGE_FULL: f32 = ${COVERAGE_FULL};`,
    pixel,
].join('\n');

export const ACCUMULATE_WGSL = [
    projection,
    PIXEL_WGSL,
    `const CHUNK_GUTTER = ${GUTTER_PX}i;`,
    `const CHROMA_SNR_CAP: f32 = ${CHROMA_SNR_CAP};`,
    accumulate,
].join('\n');
export const COMPOSITE_WGSL = [PIXEL_WGSL, fullscreen, composite].join('\n');
export const ANCHOR_WGSL = [PIXEL_WGSL, fullscreen, anchor].join('\n');
export const RESOLVE_WGSL = [
    PIXEL_WGSL,
    fullscreen,
    `const BALANCE_MIN_SPAN: f32 = ${BALANCE_MIN_SPAN};`,
    resolve,
].join('\n');
// Every blur reaches as far as the base view's pad, so a base edge pixel's blur is real sky (contrastFrame).
const BLUR_WGSL = [
    PIXEL_WGSL,
    fullscreen,
    `const BLUR_REACH_SIGMAS: f32 = ${LOCAL_CONTRAST_PAD_SIGMAS};`,
    blur,
].join('\n');
export const LOCAL_CONTRAST_WGSL = [BLUR_WGSL, contrast].join('\n');
export const BLUR_DOWN_WGSL = [BLUR_WGSL, texelTap].join('\n');
export const CHROMA_WGSL = [PIXEL_WGSL, fullscreen, chroma].join('\n');
export const OUTPUT_WGSL = [
    PIXEL_WGSL,
    fullscreen,
    `const CONTRAST_PIVOT = ${CONTRAST_PIVOT};`,
    `const CHROMA_MAX = ${CHROMA_MAX};`,
    `const CORE_WHITE_LUMA_LOW: f32 = ${CORE_WHITE_LUMA_LOW};`,
    `const CORE_WHITE_LUMA_HIGH: f32 = ${CORE_WHITE_LUMA_HIGH};`,
    finish,
    output,
].join('\n');
