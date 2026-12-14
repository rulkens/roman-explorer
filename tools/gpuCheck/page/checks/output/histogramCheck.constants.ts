import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import type { Vec4 } from '@roman-explorer/shared/@types/math/Vec4';
import type { ClipInspect } from '../../../../../packages/explorer/src/@types/overlay/histogram/ClipInspect';
import type { RgbChannel } from '../../../../../packages/explorer/src/@types/overlay/histogram/RgbChannel';
import type { HistogramCase } from '../../../@types/HistogramCase';

/** In byte and level order: a Vec3 of levels and an rgba8 texel read channel k at index k. */
export const HISTOGRAM_CHANNELS: RgbChannel[] = ['red', 'green', 'blue'];
/** histogramCheck draws an 8 × 8 display target in 2 × 2 quadrants of this many px a side, row-major. */
export const HISTOGRAM_QUADRANT_PX = 4;
export const HISTOGRAM_QUADRANTS_ACROSS = 2;
export const HISTOGRAM_TARGET_SIZE: Vec2 = [
    HISTOGRAM_QUADRANT_PX * HISTOGRAM_QUADRANTS_ACROSS,
    HISTOGRAM_QUADRANT_PX * HISTOGRAM_QUADRANTS_ACROSS,
];
/** Display-linear rgb and coverage per quadrant: black, white, a colour with blue at 0, and no data (coverage 0).
 * The colour is sRGB-decoded levels 200 and 100: 0.5776 encodes to 200.003, 0.1274 to 99.986, each far from a
 * rounding tie (the identity finish moves a value by about 1e-4). */
export const HISTOGRAM_QUADRANTS: Vec4[] = [
    [0, 0, 0, 1],
    [1, 1, 1, 1],
    [0.5776, 0.1274, 0, 1],
    [0.3, 0.3, 0.3, 0],
];
/** Each quadrant's 8-bit output levels by hand; the no-data quadrant is never counted. */
export const HISTOGRAM_QUADRANT_LEVELS: (Vec3 | null)[] = [
    [0, 0, 0],
    [255, 255, 255],
    [200, 100, 0],
    null,
];
/** The untinted output, opacity 1: the no-data quadrant is the early return's transparent (0, 0, 0, 0). */
export const HISTOGRAM_UNTINTED_BYTES: Vec4[] = [
    [0, 0, 0, 255],
    [255, 255, 255, 255],
    [200, 100, 0, 255],
    [0, 0, 0, 0],
];
/** 3 counted quadrants of 16 px: black and the colour have a channel at 0, white at 255. */
export const HISTOGRAM_EXPECTED_TOTAL = 48;
export const HISTOGRAM_EXPECTED_CLIP = { shadows: 32 / 48, highlights: 16 / 48 };
export const HISTOGRAM_TINT_CASES: HistogramCase[] = [
    {
        name: 'clip-tint-shadows',
        inspect: { shadows: true, highlights: false },
        bytes: [
            [0, 0, 255, 255],
            HISTOGRAM_UNTINTED_BYTES[1],
            [0, 0, 255, 255],
            HISTOGRAM_UNTINTED_BYTES[3],
        ],
        countsKept: true,
    },
    {
        name: 'clip-tint-highlights',
        inspect: { shadows: false, highlights: true },
        bytes: [
            HISTOGRAM_UNTINTED_BYTES[0],
            [255, 0, 0, 255],
            ...HISTOGRAM_UNTINTED_BYTES.slice(2),
        ],
        countsKept: false,
    },
];
/** Pure red is at level 0 and 255 at once; with both overlays on, the highlight tint (255, 0, 0) is drawn, not
 * the shadow tint (0, 0, 255). */
export const HISTOGRAM_BOTH_PICTURE: Vec4 = [1, 0, 0, 1];
export const HISTOGRAM_BOTH_INSPECT: ClipInspect = { shadows: true, highlights: true };
export const HISTOGRAM_BOTH_BYTES: Vec4 = [255, 0, 0, 255];
/** A readback that emits nothing within this fails its cases instead of hanging the run. */
export const HISTOGRAM_TIMEOUT_MS = 5000;
