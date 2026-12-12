import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

export const USAGE =
    'usage: npm run gpu-check -- --url http://[::1]:<port>   (a running explorer dev server)';

/** Row-major 2x2 r32float: texel (1, 0) is no data, so a sample beside it must average only 1, 3 and 5. */
export const NAN_BILINEAR_TEXTURE = [1, NaN, 3, 5];
export const ALL_NAN_TEXTURE = [NaN, NaN, NaN, NaN];
/** Side of the rgba32float target; float32 so the read-back is exact to the shader's f32. */
export const CHECK_TARGET_PX = 4;
/** Target texel read for the mean: its uv (0.375) puts it between all four taps, none with weight 0. */
export const CHECK_TEXEL: Vec2 = [1, 1];
export const CHECK_TOLERANCE = 1e-4;
/** Any fov works: the quad's corners are solved to land on the clip corners exactly. */
export const CHECK_FOV_DEG = 10;
/** `copyTextureToBuffer` needs rows padded to 256 bytes. */
export const READBACK_ROW_BYTES = 256;
/** The per-draw record's slot: the dynamic-offset stride the overlay uses. */
export const LAYER_STRIDE_BYTES = 256;
/** Layer record (overlayShaders.constants): anchor (1,0,0) = the view centre, tileOffset 0, weight 1,1,1,
 * sky 0; spread 1, filterGain 1, preview 1 (no gutter, so a 2x2 texture is all interior; no stretch). */
export const CHECK_LAYER = [1, 0, 0, 0, 1, 1, 1, 0, 1, 1, 1, 0];
/** Display: curve linear, combine add, colormap none, black 0, white 1, softness 1, gain 1, opacity 1. */
export const CHECK_DISPLAY_WORDS = [1, 1, 0];
export const CHECK_DISPLAY_FLOATS = [0, 1, 1, 1, 1];
/** View m = identity (column-major, columns padded to 16 B): the view centre is +x, as the layer anchor says. */
export const CHECK_VIEW_BASIS = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
