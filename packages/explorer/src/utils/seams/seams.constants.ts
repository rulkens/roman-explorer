import type { EdgeSide } from '@roman-explorer/data/@types/levels/EdgeSide';
import { CORE_PX } from '@roman-explorer/data/utils/levels/levels.constants';

/** Neighbouring skycells sit one core apart; the crpix step is B - A in pixels. */
export const SKYCELL_STEP_PX = CORE_PX;
/** The strip of the neighbour that shows the same sky as a given side. */
export const OPPOSITE_SIDE: Record<EdgeSide, EdgeSide> = {
    xLow: 'xHigh',
    xHigh: 'xLow',
    yLow: 'yHigh',
    yHigh: 'yLow',
};
