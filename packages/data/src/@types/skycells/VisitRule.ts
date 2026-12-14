import type { InventoryRow } from './InventoryRow';

/**
 * Whether row `a` should replace `b` as the skycell × filter's coadd.
 * A strict order: false for a row against itself, so a rebuild picks the same coadd.
 */
export type VisitRule = (a: InventoryRow, b: InventoryRow) => boolean;
