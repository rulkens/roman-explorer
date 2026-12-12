import type { EdgeSide } from '../../@types/levels/EdgeSide';

export const SOURCE_PX = 5000;
export const CROP_PX = 100;
export const CORE_PX = SOURCE_PX - 2 * CROP_PX;
export const LEVEL_COUNT = 6;
export const CHUNK_PX = 600;
export const GUTTER_PX = 1;
export const EDGE_BIN = 8;
/** A neighbour's border covers this much of our core edge, so the strips span twice the crop. */
export const OVERLAP_PX = 2 * CROP_PX;
/** Level whose pixels feed the histogram. */
export const HISTOGRAM_LEVEL = 2;
/** The edges file's row-block order; `cutEdges` writes it and the explorer's seam code reads it. */
export const EDGE_SIDES: readonly EdgeSide[] = ['xLow', 'xHigh', 'yLow', 'yHigh'];
