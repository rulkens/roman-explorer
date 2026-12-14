import type { VisitOrder } from './VisitOrder';

/**
 * How a region shows a pair: its visits ranked by `order`, the first the pair's coadd; all of them
 * stacked when `stacks`, else the first alone.
 */
export type VisitRule = { order: VisitOrder; stacks: boolean };
