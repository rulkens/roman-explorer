import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { MosaicDisplay } from '../../packages/explorer/src/@types/mosaic/display/MosaicDisplay';
import type { OverlayView } from '../../packages/explorer/src/@types/overlay/OverlayView';
import type { OverlayDraw } from '../../packages/explorer/src/services/mosaicOverlay/@types/OverlayDraw';
import type { ResolveCase } from './@types/ResolveCase';

export const USAGE =
    'usage: npm run gpu-check -- --url http://[::1]:<port>   (a running explorer dev server)';
/** Page modules under `page/checks/`, each exporting a function of its file's name that returns GpuCheckResult[]. */
export const PAGE_CHECKS = [
    'accumulate/nanBilinearCheck',
    'frame/resolveCheck',
    'accumulate/projectionCheck',
    'accumulate/noiseCheck',
    'frame/groupsCheck',
    'frame/finishCheck',
    'frame/contrastCheck',
    'frame/balanceCheck',
    'frame/chromaCheck',
    'output/histogramCheck',
    'accumulate/backgroundCheck',
    'accumulate/saturationCheck',
    'accumulate/satSeamCheck',
    'cost/frameCostCheck',
    'tile/tileSeamCheck',
];

/** A row-major 2x2 chunk core: texel (1, 0) is no data, so a sample beside it must average only 1, 3 and 5. */
export const NAN_BILINEAR_TEXTURE = [1, NaN, 3, 5];
export const ALL_NAN_TEXTURE = [NaN, NaN, NaN, NaN];
/** Texel (1, 0) is saturated: its tap must count as the layer's white point, not as no data. */
export const SATURATED_TEXTURE = [1, Infinity, 3, 5];
export const CHECK_TARGET_PX = 4;
/** Its uv (0.375) lies between all four taps, none with weight 0. */
export const CHECK_TEXEL: Vec2 = [1, 1];
export const CHECK_TOLERANCE = 1e-4;
/** The output pass's target in the checks: float, so a hand value is compared before the canvas's 8-bit rounding. */
export const CHECK_OUTPUT_FORMAT: GPUTextureFormat = 'rgba32float';
/** The resolve check's target: the canvas's 8 bits, so its cases compare bytes. */
export const CHECK_BYTES_FORMAT: GPUTextureFormat = 'rgba8unorm';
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
/** A level-0 chunk draw: the shader skips a gutter ring, so a 2x2 texture samples its four texels equally. */
export const CHECK_DRAW: OverlayDraw = {
    anchor: [1, 0, 0],
    filter: 'F158',
    background: [0, 0, 0],
    level: 0,
};
/** A constant 1.0 core in its NaN gutter (sky 0, spread 1) under a tilted background (constant, d/du, d/dv): at
 * CHECK_TEXEL's uv 0.375 the background is 0.2 + 0.4·(−0.125) − 0.2·(−0.125) = 0.175, so n = 0.825. */
export const BACKGROUND_CORE = [
    NaN,
    NaN,
    NaN,
    NaN,
    NaN,
    1,
    1,
    NaN,
    NaN,
    1,
    1,
    NaN,
    NaN,
    NaN,
    NaN,
    NaN,
];
export const BACKGROUND_PLANE: Vec3 = [0.2, 0.4, -0.2];
export const BACKGROUND_EXPECTED = 0.825;
/** The file set the check's chunks are uploaded under (their texture cache key). */
export const CHECK_FILE_SET_NAME = 'check';
/** The mosaic opacity every check draws at: opaque, so a read texel is the drawn colour itself. */
export const CHECK_OPACITY = 1;
/** One filter in one group, weight white; the accumulate pass writes its normalised sample unstretched. */
export const CHECK_DISPLAY: MosaicDisplay = {
    layers: [
        {
            filter: 'F158',
            group: 0,
            luminance: 0,
            sky: 0,
            spread: 1,
            gain: 1,
            measured: true,
            sigmas: [],
        },
    ],
    groupWeights: [[1, 1, 1]],
    stretch: {
        curve: 'linear',
        exposure: 0,
        black: 0,
        white: 1,
        softness: 1,
        soften: 'fixed',
        noiseSigmas: 3,
    },
    combine: 'lupton',
    colormap: null,
    offsets: {},
    planes: {},
    fade: null,
    luminance: 0,
    tone: { contrast: 1, curve: [0, 0.25, 0.5, 0.75, 1], tangents: [1, 1, 1, 1, 1] },
    saturation: { saturation: 1, vibrance: 0 },
    localContrast: { radius: 20, compress: 0, knee: 0.25, detail: 1 },
    chroma: { radius: 0, fade: 0 },
    balance: null,
};

/** noiseCheck: a level-1 chunk draw (gutter 1, so a 2x2 texture of equal values samples that value). Each case pools
 * σ 0.1 at the level its step reads and 0.4 at the other, so reading the wrong level fails it. */
export const NOISE_DRAW: OverlayDraw = { ...CHECK_DRAW, level: 1 };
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
    stretch: {
        curve: 'asinh',
        exposure: 0,
        black: 0,
        white: 4,
        softness: 1,
        soften: 'noise',
        noiseSigmas: 2,
    },
};
/** The same doubling from one stop of exposure on a filter at gain 1: the knee stays at the filter's noise too. */
export const SOFTEN_EXPOSURE_DISPLAY: MosaicDisplay = {
    ...SOFTEN_DISPLAY,
    layers: [{ ...SOFTEN_DISPLAY.layers[0], gain: 1 }],
    stretch: { ...SOFTEN_DISPLAY.stretch, exposure: 1 },
};
export const SOFTEN_EXPECTED = Math.asinh(10) / Math.asinh(20);
export const SOFTEN_EXPECTED_SOFTNESS = 0.2;
/** The group target and the composite pair are 16-bit floats: 11 significant bits. */
export const HALF_FLOAT_TOLERANCE = 1e-3;

/** add: the resolve divides by alpha, no stretch of its own; Lupton divides the softness target by
 * alpha too. A case's softness texel is the weighted sum, as the composite pass writes it. */
export const RESOLVE_CASES: ResolveCase[] = [
    // Linear (3, 1.5, 0.75) is past white, so the output pass must scale it to (1, 0.5, 0.25), keeping the hue.
    // sRGB: 255 * (1.055 * 0.5^(1/2.4) - 0.055) = 187.5, 0.25 -> 137.0. Clamping each channel gives (255, 255, 225)
    // instead.
    {
        name: 'highlight-hue',
        summed: { r: 3, g: 1.5, b: 0.75, a: 1 },
        softness: 0,
        display: { ...CHECK_DISPLAY, combine: 'add' },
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
/** Mirrored in probes/projectionProbe.wesl: one corner per invocation; a Corner is two vec3f, each padded to 16 B. */
export const PROBE_WORKGROUP = 64;
export const CORNER_FLOATS = 8;
