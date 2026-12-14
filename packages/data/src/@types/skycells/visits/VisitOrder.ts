import type { InventoryRow } from '../InventoryRow';

/**
 * Ranks a pair's visits, best first: negative when `a` comes before `b`. A strict order, 0 only for a
 * row against itself, so a rebuild ranks the same.
 */
export type VisitOrder = (a: InventoryRow, b: InventoryRow) => number;
