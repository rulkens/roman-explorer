import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import type { ClipInspect } from '../../../@types/overlay/histogram/ClipInspect';
import type { RgbChannel } from '../../../@types/overlay/histogram/RgbChannel';
import type { ClipSide } from '../../../@types/overlay/histogram/ClipSide';

/** The output is 8 bits per channel, so a histogram has one bin per level. */
export const HISTOGRAM_LEVELS = 256;

export const CLIP_INSPECT_OFF: ClipInspect = { shadows: false, highlights: false };

/** The bit of the display row's clip word each overlay owns (layout: shaders/lib/display.wesl). */
export const CLIP_INSPECT_BITS: Record<ClipSide, number> = { shadows: 1, highlights: 2 };

/** The clip overlays' colours, sRGB output values: the shader mirrors them, the panel reads them through `cssRgb`. */
export const CLIP_TINTS: Record<ClipSide, Vec3> = { shadows: [0, 0, 1], highlights: [1, 0, 0] };

/** A clipped share below this reads "<0.1 %" instead of a figure. */
export const CLIP_SHARE_TRACE = 0.001;

/** The channels in draw order. */
export const RGB_CHANNELS: readonly RgbChannel[] = ['red', 'green', 'blue'];

/** The ends of the range, shadows first. */
export const CLIP_SIDES: readonly ClipSide[] = ['shadows', 'highlights'];

/** A share's unit: a no-break space keeps the figure and its sign on one line. */
export const NO_BREAK_PERCENT = ' %';
