import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import type { MosaicDisplay } from '../../../../../packages/explorer/src/@types/mosaic/display/MosaicDisplay';
import type { OverlayView } from '../../../../../packages/explorer/src/@types/overlay/OverlayView';
import { CHECK_DISPLAY } from '../../../gpuCheck.constants';

/** contrastCheck: a 64 × 32 screen of about 1″ pixels, so σ 9″ makes the base pixel σ / 4 = 2.25″ (above two
 * screen pixels) and σ four base pixels; the pad, 3σ = 27″, is 12 base pixels. */
export const CONTRAST_VIEW: OverlayView = {
    centre: [0, 0],
    fovDeg: 64 / 3600,
    rotationDeg: 0,
    size: [64, 32],
    dpr: 1,
};
export const CONTRAST_RADIUS = 9;
/** Readback rows: 64 rgba32float texels, already a multiple of 256 B. */
export const CONTRAST_ROW_BYTES = 64 * 16;

/** (1) Identity: the step absent over a colour whose finish-identity sRGB is known (finishCheck), base an edge. */
export const IDENTITY_DISPLAY: MosaicDisplay = {
    ...CHECK_DISPLAY,
    localContrast: { radius: CONTRAST_RADIUS, compress: 0, knee: 0.25, detail: 1 },
};
export const IDENTITY_RGB: Vec3 = [0.5, 0.25, 0.125];
export const IDENTITY_SRGB: Vec3 = [0.7354, 0.5371, 0.3886];

/** (2), (4) Grey 0.5 is log2 luma −1, above the knee's −2: b′ = −2 + 0.5 · 1 = −1.5 and the detail is 0, so
 * 0.5 · 2^−0.5 = 0.353553, sRGB 0.629083. The hole is the screen square within 6 px of the centre. */
export const COMPRESS_DISPLAY: MosaicDisplay = {
    ...CHECK_DISPLAY,
    localContrast: { radius: CONTRAST_RADIUS, compress: 0.5, knee: 0.25, detail: 1 },
};
export const FLAT_GREY = 0.5;
export const FLAT_SRGB = 0.629083;
export const HOLE_HALF_PX = 6;

/** (3) Compress 0 and detail 0 make the output's luma 2^b, so the base reads back through it: across a step of grey
 * 0.05 | 0.8 (log2 −4.3219 | −0.3219) it must follow −4.3219 + 4 Φ(x / σ). */
export const BASE_DISPLAY: MosaicDisplay = {
    ...CHECK_DISPLAY,
    localContrast: { radius: CONTRAST_RADIUS, compress: 0, knee: 0.25, detail: 0 },
};
export const EDGE_GREYS = [0.05, 0.8];

/** sRGB with four significant digits and the half-float display path. */
export const CONTRAST_TOLERANCE = 1e-3;
/** log2 luma: 3σ truncation (0.0054), bilinear sampling of the base and its half floats. */
export const BASE_TOLERANCE = 2e-2;
