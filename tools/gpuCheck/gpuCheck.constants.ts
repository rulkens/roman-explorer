import type { LevelImage } from '@roman-explorer/data/@types/levels/LevelImage';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { MosaicDisplay } from '../../packages/explorer/src/@types/mosaic/MosaicDisplay';
import type { OverlayView } from '../../packages/explorer/src/@types/overlay/OverlayView';
import type { OverlayDraw } from '../../packages/explorer/src/services/mosaicOverlay/@types/OverlayDraw';
import type { ResolveCase } from './@types/ResolveCase';

export const USAGE =
    'usage: npm run gpu-check -- --url http://[::1]:<port>   (a running explorer dev server)';
/** Page modules under `page/`, each exporting a function of its file's name that returns GpuCheckResult[]. */
export const PAGE_CHECKS = ['nanBilinearCheck', 'resolveCheck', 'projectionCheck', 'noiseCheck'];

/** Row-major 2x2 r32float: texel (1, 0) is no data, so a sample beside it must average only 1, 3 and 5. */
export const NAN_BILINEAR_TEXTURE = [1, NaN, 3, 5];
export const ALL_NAN_TEXTURE = [NaN, NaN, NaN, NaN];
/** Texel (1, 0) is saturated: its tap must count as the layer's white point, not as no data. */
export const SATURATED_TEXTURE = [1, Infinity, 3, 5];
export const CHECK_TARGET_PX = 4;
/** Its uv (0.375) lies between all four taps, none with weight 0. */
export const CHECK_TEXEL: Vec2 = [1, 1];
export const CHECK_TOLERANCE = 1e-4;
/** `copyTextureToBuffer` needs rows padded to 256 bytes. */
export const READBACK_ROW_BYTES = 256;
/** Centre (0, 0) at rotation 0 makes the view basis the identity, so the layer's anchor +x is the view centre.
 * Any fov works: the quad's corners are solved to land on the clip corners exactly. */
export const CHECK_VIEW: OverlayView = {
    centre: [0, 0],
    fovDeg: 10,
    rotationDeg: 0,
    size: [CHECK_TARGET_PX, CHECK_TARGET_PX],
    dpr: 1,
};
/** Any sky works: the expected sample normalises by the same one. */
export const CHECK_PREVIEW_SKY = 0.25;
/** A preview draw (no gutter: the 2x2 texture is the whole image) without a histogram, so it levels from its own sky and the preview spread. */
export const CHECK_DRAW: OverlayDraw = {
    anchor: [1, 0, 0],
    filter: 'F158',
    fileSetName: 'check',
    histogram: null,
    previewSky: CHECK_PREVIEW_SKY,
    coreRect: [0, 0, 1, 1],
};
/** What a preview binds as its σ grid: one NaN, so it never fades or softens by noise. */
export const NO_SIGMA: LevelImage = { width: 1, height: 1, data: new Float32Array([NaN]) };
/** Lupton: the accumulate pass writes the normalised sample unstretched, so add mode's per-layer stretch goes unexercised. */
export const CHECK_DISPLAY: MosaicDisplay = {
    layers: [{ filter: 'F158', weight: [1, 1, 1], sky: 0, spread: 1, gain: 1, measured: true }],
    stretch: { curve: 'linear', black: 0, white: 1, softness: 1, soften: 'fixed', noiseSigmas: 3 },
    combine: 'lupton',
    colormap: null,
    offsets: {},
    fade: null,
    gain: 1,
    opacity: 1,
};

/** noiseCheck: a chunk draw (gutter 1, so a 2x2 texture of equal values samples that value) over a 6x6 σ grid of 0.1. */
export const NOISE_DRAW: OverlayDraw = { ...CHECK_DRAW, previewSky: null };
export const NOISE_SIGMA: LevelImage = {
    width: 6,
    height: 6,
    data: new Float32Array(36).fill(0.1),
};
const NOISE_DISPLAY: MosaicDisplay = {
    ...CHECK_DISPLAY,
    layers: [{ ...CHECK_DISPLAY.layers[0], sky: 0.9 }],
    combine: 'add',
};
/** v 1.0 is 1σ above sky 0.9: n 0.1 times smoothstep(0, 2, 1) = 0.5, stretched linearly 0 -> 1. */
export const FADE_VALUE = 1;
export const FADE_DISPLAY: MosaicDisplay = { ...NOISE_DISPLAY, fade: 2 };
export const FADE_EXPECTED = 0.05;
/** v 1.9 is n 1 above sky 0.9; softness 2 · 0.1 / spread 1 · gain 1 = 0.2, so asinh(1/0.2) / asinh(2/0.2). */
export const SOFTEN_VALUE = 1.9;
export const SOFTEN_DISPLAY: MosaicDisplay = {
    ...NOISE_DISPLAY,
    stretch: { curve: 'asinh', black: 0, white: 2, softness: 1, soften: 'noise', noiseSigmas: 2 },
};
export const SOFTEN_EXPECTED = Math.asinh(5) / Math.asinh(10);
export const SOFTEN_EXPECTED_SOFTNESS = 0.2;
/** σ = 0.1 · (column + 1) + 0.01 · (row + 1): linear on both axes, so the bilinear sample is exact and a transposed
 * or unmapped lookup lands elsewhere. */
export const PLACEMENT_SIGMA: LevelImage = {
    width: 6,
    height: 6,
    data: Float32Array.from(
        { length: 36 },
        (_, k) => 0.1 * ((k % 6) + 1) + 0.01 * (Math.floor(k / 6) + 1),
    ),
};
/** A chunk covering the core's x 0.5–1, y 0.25–0.75. CHECK_TEXEL's uv 0.375 maps to core (0.6875, 0.4375), texel
 * (3.625, 2.125) of the grid: σ 0.4625 + 0.03125, softness 2 · 0.49375. The whole core would give 2 · 0.3025. */
export const PLACEMENT_DRAW: OverlayDraw = { ...NOISE_DRAW, coreRect: [0.5, 0.25, 0.5, 0.5] };
export const PLACEMENT_EXPECTED_SOFTNESS = 0.9875;
/** The softness target is r16float: 11 significant bits. */
export const SOFTNESS_TOLERANCE = 1e-3;

/** add: the resolve divides by alpha and applies gain, no stretch of its own; Lupton divides the softness target by
 * alpha too. A case's softness texel is the weighted sum, as the accumulate pass writes it. */
export const RESOLVE_CASES: ResolveCase[] = [
    // Gain 2 lifts the texel to linear (3, 1.5, 0.75): past white, so the resolve must scale it to (1, 0.5, 0.25),
    // keeping the hue. sRGB: 255 * (1.055 * 0.5^(1/2.4) - 0.055) = 187.5, 0.25 -> 137.0. Clamping each channel
    // gives (255, 255, 225) instead.
    {
        name: 'highlight-hue',
        summed: { r: 1.5, g: 0.75, b: 0.375, a: 1 },
        softness: 0,
        display: { ...CHECK_DISPLAY, combine: 'add', gain: 2 },
        bytes: [255, 188, 137, 255],
    },
    // Mean -0.05 lies below 0 but 0.05 above black -0.1: linear 0 to 1 over black..white stretches it to 0.05, and
    // each channel less black, (0.08, 0.05, 0.02), scales by 0.05 / 0.05. sRGB: 79.9, 63.2, 38.7.
    {
        name: 'lupton-black',
        summed: { r: -0.02, g: -0.05, b: -0.08, a: 1 },
        softness: 1,
        display: {
            ...CHECK_DISPLAY,
            stretch: { ...CHECK_DISPLAY.stretch, black: -0.1, white: 0.9 },
        },
        bytes: [80, 63, 39, 255],
    },
    // The softness texel holds Σ soft · weight: 0.4 over alpha 2 is soft 0.2 at mean 1, asinh(5) / asinh(10) =
    // 0.7713 -> sRGB 227.4. display.softness 1 would give asinh(1) / asinh(2) -> 205.0.
    {
        name: 'lupton-softness',
        summed: { r: 2, g: 2, b: 2, a: 2 },
        softness: 0.4,
        display: { ...CHECK_DISPLAY, stretch: SOFTEN_DISPLAY.stretch },
        bytes: [227, 227, 227, 255],
    },
];
/** 187.5 sits on a rounding edge, and f32 pow differs by GPU. */
export const RESOLVE_TOLERANCE_BYTES = 1;

/** NGC 2862: the projection check fetches the real skycells within the radius and centres on one of their corners. */
export const PROJECTION_TARGET: Vec2 = [141.18, 26.75];
export const PROJECTION_FETCH_RADIUS_DEG = 1;
export const PROJECTION_FOVS_DEG = [2, 0.5, 0.05, 0.01];
export const PROJECTION_ROTATIONS_DEG = [0, 30];
/** Device px; 0.5 is the limit; the first spike measured at most 0.32. */
export const PROJECTION_TOLERANCE_PX = 0.5;
/** The view centre sits this far (fractions of the fov, east and north) from a skycell corner, so that corner
 * is measured off-centre even at the smallest fov. */
export const PROJECTION_CENTRE_SHIFT: Vec2 = [0.2, 0.1];
export const PROJECTION_SKY_STYLE: Partial<CSSStyleDeclaration> = {
    position: 'fixed',
    left: '0',
    top: '0',
    width: '960px',
    height: '640px',
    zIndex: '1000',
};
/** projectionProbe.wgsl: one corner per invocation; a Corner is two vec3f, each padded to 16 B. */
export const PROBE_WORKGROUP = 64;
export const CORNER_FLOATS = 8;
