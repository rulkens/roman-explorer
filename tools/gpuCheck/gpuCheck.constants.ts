import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { MosaicDisplay } from '../../packages/explorer/src/@types/mosaic/MosaicDisplay';
import type { OverlayView } from '../../packages/explorer/src/@types/overlay/OverlayView';
import type { OverlayDraw } from '../../packages/explorer/src/services/mosaicOverlay/@types/OverlayDraw';
import type { GroupsCase } from './@types/GroupsCase';
import type { LuminanceCase } from './@types/LuminanceCase';
import type { ResolveCase } from './@types/ResolveCase';

export const USAGE =
    'usage: npm run gpu-check -- --url http://[::1]:<port>   (a running explorer dev server)';
/** Page modules under `page/`, each exporting a function of its file's name that returns GpuCheckResult[]. */
export const PAGE_CHECKS = [
    'nanBilinearCheck',
    'resolveCheck',
    'projectionCheck',
    'noiseCheck',
    'groupsCheck',
    'finishCheck',
];

/** Row-major 2x2 r32float: texel (1, 0) is no data, so a sample beside it must average only 1, 3 and 5. */
export const NAN_BILINEAR_TEXTURE = [1, NaN, 3, 5];
export const ALL_NAN_TEXTURE = [NaN, NaN, NaN, NaN];
/** Texel (1, 0) is saturated: its tap must count as the layer's white point, not as no data. */
export const SATURATED_TEXTURE = [1, Infinity, 3, 5];
export const CHECK_TARGET_PX = 4;
/** Its uv (0.375) lies between all four taps, none with weight 0. */
export const CHECK_TEXEL: Vec2 = [1, 1];
export const CHECK_TOLERANCE = 1e-4;
/** The resolve's target in the checks: float, so a hand value is compared before the canvas's 8-bit rounding. */
export const CHECK_OUTPUT_FORMAT: GPUTextureFormat = 'rgba32float';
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
    level: 0,
};
/** One filter in one group, weight white; the accumulate pass writes its normalised sample unstretched. */
export const CHECK_DISPLAY: MosaicDisplay = {
    layers: [
        {
            filter: 'F158',
            group: 0,
            sky: 0,
            spread: 1,
            gain: 1,
            measured: true,
            sigmas: [],
        },
    ],
    groupWeights: [[1, 1, 1]],
    stretch: { curve: 'linear', black: 0, white: 1, softness: 1, soften: 'fixed', noiseSigmas: 3 },
    combine: 'lupton',
    colormap: null,
    offsets: {},
    fade: null,
    gain: 1,
    opacity: 1,
    luminance: 0,
    tone: { contrast: 1, curve: [0, 0.25, 0.5, 0.75, 1], tangents: [1, 1, 1, 1, 1] },
    saturation: { saturation: 1, vibrance: 0 },
};

/** noiseCheck: a level-1 chunk draw (gutter 1, so a 2x2 texture of equal values samples that value). Each case pools
 * σ 0.1 at the level its step reads and 0.4 at the other, so reading the wrong level fails it. */
export const NOISE_DRAW: OverlayDraw = { ...CHECK_DRAW, previewSky: null, level: 1 };
const NOISE_DISPLAY: MosaicDisplay = {
    ...CHECK_DISPLAY,
    layers: [{ ...CHECK_DISPLAY.layers[0], sky: 0.9 }],
    combine: 'add',
};
/** v 1.0 is 1σ (the drawn level's) above sky 0.9: n 0.1 times smoothstep(0, 2, 1) = 0.5, stretched linearly 0 -> 1. */
export const FADE_VALUE = 1;
export const FADE_DISPLAY: MosaicDisplay = {
    ...NOISE_DISPLAY,
    layers: [{ ...NOISE_DISPLAY.layers[0], sigmas: [0.4, 0.1] }],
    fade: 2,
};
export const FADE_EXPECTED = 0.05;
/** v 1.9 is 1 above sky 0.9, n 2 at gain 2; softness 2 · level 0's σ 0.1 / spread 1 = 0.2, gain left out, so
 * asinh(2/0.2) / asinh(4/0.2). A knee scaled by the gain (0.4) reads asinh(5) / asinh(10) instead. */
export const SOFTEN_VALUE = 1.9;
export const SOFTEN_DISPLAY: MosaicDisplay = {
    ...NOISE_DISPLAY,
    layers: [{ ...NOISE_DISPLAY.layers[0], sigmas: [0.1, 0.4], gain: 2 }],
    stretch: { curve: 'asinh', black: 0, white: 4, softness: 1, soften: 'noise', noiseSigmas: 2 },
};
export const SOFTEN_EXPECTED = Math.asinh(10) / Math.asinh(20);
export const SOFTEN_EXPECTED_SOFTNESS = 0.2;
/** The group target and the composite pair are 16-bit floats: 11 significant bits. */
export const HALF_FLOAT_TOLERANCE = 1e-3;

/** groupsCheck: two filters of one colour (sky 0, spread 1, gain 1) drawn as level-1 chunks, asinh black 0 white 1
 * softness 0.1, add. The group stretches the members' mean: 0.2 and 0.6 give asinh(0.4 / 0.1) / asinh(1 / 0.1), not
 * the mean of their stretches (0.65630); a member with no data leaves the other's asinh(6) / asinh(10). */
export const GROUPS_DISPLAY: MosaicDisplay = {
    ...CHECK_DISPLAY,
    layers: ['F062', 'F106'].map((filter) => ({ ...CHECK_DISPLAY.layers[0], filter })),
    stretch: { curve: 'asinh', black: 0, white: 1, softness: 0.1, soften: 'fixed', noiseSigmas: 3 },
    combine: 'add',
};
export const GROUPS_CASES: GroupsCase[] = [
    { name: 'groups-mean-stretch', values: [0.2, 0.6], expected: Math.asinh(4) / Math.asinh(10) },
    { name: 'groups-missing-member', values: [NaN, 0.6], expected: Math.asinh(6) / Math.asinh(10) },
];

/** groupsCheck, screen: two groups of one filter each, W 0.5 grey, linear 0 -> 1, resolved at gain 1, opacity 1 into
 * rgba32float. 0.6 and 0.4 screen to 1 - (1 - 0.3)(1 - 0.2) = 0.44 linear, sRGB 0.6944. With the 0.4 member NaN only
 * the first group covers the pixel (alpha 0.5): 1 - exp(-(-ln 0.7) / 0.5) = 1 - 0.7^2 = 0.51, sRGB 0.7419. */
export const SCREEN_DISPLAY: MosaicDisplay = {
    ...GROUPS_DISPLAY,
    layers: GROUPS_DISPLAY.layers.map((layer, group) => ({ ...layer, group })),
    groupWeights: [
        [0.5, 0.5, 0.5],
        [0.5, 0.5, 0.5],
    ],
    stretch: CHECK_DISPLAY.stretch,
    combine: 'screen',
};
export const SCREEN_CASES: GroupsCase[] = [
    { name: 'screen-two-groups', values: [0.6, 0.4], expected: 0.6944 },
    { name: 'screen-missing-group', values: [0.6, NaN], expected: 0.7419 },
];

/** groupsCheck, luminance: one colour group of W 1 at n 0.25 plus a luminance layer, linear 0 -> 1, add, resolved into
 * rgba32float. Amount 1 sets the luma to 0.5 (sRGB 0.7354), amount 0.5 to 0.375 (0.6461); a luminance texel with no
 * data leaves the colour alone, 0.25 (0.5371). */
export const LUMINANCE_DISPLAY: MosaicDisplay = {
    ...CHECK_DISPLAY,
    layers: [
        { ...CHECK_DISPLAY.layers[0], filter: 'F062' },
        { ...CHECK_DISPLAY.layers[0], filter: 'F146', group: 'luminance' },
    ],
    combine: 'add',
};
export const LUMINANCE_CASES: LuminanceCase[] = [
    { name: 'luminance-amount-1', values: [0.25, 0.5], amount: 1, expected: 0.7354 },
    { name: 'luminance-amount-half', values: [0.25, 0.5], amount: 0.5, expected: 0.6461 },
    { name: 'luminance-no-data', values: [0.25, NaN], amount: 1, expected: 0.5371 },
];

/** add: the resolve divides by alpha and applies gain, no stretch of its own; Lupton divides the softness target by
 * alpha too. A case's softness texel is the weighted sum, as the composite pass writes it. */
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
        display: { ...CHECK_DISPLAY, stretch: { ...SOFTEN_DISPLAY.stretch, white: 2 } },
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
