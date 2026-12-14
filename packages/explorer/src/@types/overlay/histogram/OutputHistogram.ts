import type { ClipSide } from './ClipSide';
import type { RgbChannel } from './RgbChannel';

/**
 * The mosaic pixels on screen by 8-bit output level, as plain arrays (the store's serializability check).
 * Shares are of `total`, and 0 (never NaN) when `total` is 0.
 */
export type OutputHistogram = {
    /** 256 counts per channel, level 0 to 255. */
    readonly bins: Readonly<Record<RgbChannel, readonly number[]>>;
    /** Mosaic pixels counted; every pixel adds one to each channel. */
    readonly total: number;
    /** Share with any channel at each end: the figure beside the triangle and the pixels the overlay paints. */
    readonly clip: Readonly<Record<ClipSide, number>>;
};
