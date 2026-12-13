import type { EdgeSide } from '../../@types/levels/EdgeSide';

export const SOURCE_PX = 5000;
export const CROP_PX = 100;
export const CORE_PX = SOURCE_PX - 2 * CROP_PX;
export const LEVEL_COUNT = 6;
export const LEVEL_MANIFEST_VERSION = 3;
export const CHUNK_PX = 600;
export const GUTTER_PX = 1;
export const EDGE_BIN = 8;
/** A neighbour's border covers this much of our core edge, so the strips span twice the crop. */
export const OVERLAP_PX = 2 * CROP_PX;
/** Level whose pixels feed the histogram. */
export const HISTOGRAM_LEVEL = 2;
/** The edges file's row-block order; `cutEdges` writes it and the explorer's seam code reads it. */
export const EDGE_SIDES: readonly EdgeSide[] = ['xLow', 'xHigh', 'yLow', 'yHigh'];
/**
 * asinh(v) range and bin count of the level histogram: v of about -74 to 11 000 MJy/sr. A bin is
 * 15/N · √(1 + v²) MJy/sr wide: 0.0009 at a 0.1 sky, under the darkest level-2 sky σ measured (0.0015).
 * 16 384 is the smallest power of two whose pooled p5/p50 land within 0.1σ of exact; a manifest is ~40 KB of JSON.
 */
export const HISTOGRAM_BINS = 16384;
export const HISTOGRAM_ASINH_MIN = -5;
export const HISTOGRAM_ASINH_MAX = 10;
/** RXL1 chunk wire format: magic, then width, height, gutter as u32 LE, then the floats. */
export const CHUNK_MAGIC = 'RXL1';
export const CHUNK_HEADER_BYTES = 16;
