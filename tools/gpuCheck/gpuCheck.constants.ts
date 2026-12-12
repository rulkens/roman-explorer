import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { MosaicDisplay } from '../../packages/explorer/src/@types/mosaic/MosaicDisplay';
import type { OverlayView } from '../../packages/explorer/src/@types/overlay/OverlayView';
import type { OverlayDraw } from '../../packages/explorer/src/services/mosaicOverlay/@types/OverlayDraw';

export const USAGE =
    'usage: npm run gpu-check -- --url http://[::1]:<port>   (a running explorer dev server)';
/** Page modules under `page/`, each exporting a function of its file's name that returns GpuCheckResult[]. */
export const PAGE_CHECKS = ['nanBilinearCheck', 'highlightCheck', 'projectionCheck'];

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
};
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

/** One summed accumulate texel (rgb weighted values, alpha the weight) that the display's gain 2 lifts to linear
 * (3, 1.5, 0.75): past white, so the resolve must scale it to (1, 0.5, 0.25), keeping the hue. */
export const HIGHLIGHT_SUMMED: GPUColorDict = { r: 1.5, g: 0.75, b: 0.375, a: 1 };
/** add: the resolve divides by alpha and applies gain, no stretch of its own. */
export const HIGHLIGHT_DISPLAY: MosaicDisplay = { ...CHECK_DISPLAY, combine: 'add', gain: 2 };
/** sRGB bytes of linear (1, 0.5, 0.25): 255 * (1.055 * 0.5^(1/2.4) - 0.055) = 187.5 and 255 * (1.055 *
 * 0.25^(1/2.4) - 0.055) = 137.0; alpha the opacity. Per-channel clamping gives (255, 255, 225) instead. */
export const HIGHLIGHT_EXPECTED_BYTES = [255, 188, 137, 255];
/** 187.5 sits on a rounding edge, and f32 pow differs by GPU. */
export const HIGHLIGHT_TOLERANCE_BYTES = 1;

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
