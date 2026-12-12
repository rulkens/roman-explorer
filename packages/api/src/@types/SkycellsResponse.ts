import type { Skycell } from '@roman-explorer/data/skycells/Skycell';

/** Body of GET /api/skycells; `tooWide` means the ranges hold more than ROW_CAP skycells. */
export type SkycellsResponse = { skycells: Skycell[] } | { tooWide: true };
