import { DEG } from '@roman-explorer/data/skycells.constants';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

export const USAGE =
    'usage: npm run gpu-check -- --url http://[::1]:<port>   (a running explorer dev server)';

/** Row-major 2x2 r32float: texel (1, 0) is no data, so a sample beside it must average only 1, 3 and 5. */
export const NAN_BILINEAR_TEXTURE = [1, NaN, 3, 5];
export const ALL_NAN_TEXTURE = [NaN, NaN, NaN, NaN];
export const CHECK_TARGET_PX = 4;
/** Its uv (0.375) lies between all four taps, none with weight 0. */
export const CHECK_TEXEL: Vec2 = [1, 1];
export const CHECK_TOLERANCE = 1e-4;
/** Any fov works: the quad's corners are solved to land on the clip corners exactly. */
export const CHECK_FOV_RAD = 10 * DEG;
/** `copyTextureToBuffer` needs rows padded to 256 bytes. */
export const READBACK_ROW_BYTES = 256;
export const LAYER_STRIDE_BYTES = 256;
/** Layer (overlayShaders.constants): anchor +x, tileOffset 0, weight 1, sky 0, spread 1, gain 1, preview 1 (no gutter). */
export const CHECK_LAYER = [1, 0, 0, 0, 1, 1, 1, 0, 1, 1, 1, 0];
/** Display: linear, lupton (the accumulate pass writes the sample unstretched), no colormap; black 0, white 1, softness 1, gain 1, opacity 1. */
export const CHECK_DISPLAY_WORDS = [1, 0, 0];
export const CHECK_DISPLAY_FLOATS = [0, 1, 1, 1, 1];
/** Identity view basis (column-major, columns padded to 16 B): the view centre is +x, the layer's anchor. */
export const CHECK_VIEW_BASIS = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
