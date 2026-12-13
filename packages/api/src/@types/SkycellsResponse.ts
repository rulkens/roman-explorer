import type { Skycell } from '@roman-explorer/data/skycells/Skycell';

/**
 * The body of a 200 answer to GET /api/skycells: the skycells in the requested hp ranges.
 * `tooWide` means the ranges hold more than ROW_CAP skycells; the client then keeps the MOC only.
 */
export type SkycellsResponse = { skycells: Skycell[] } | { tooWide: true };
