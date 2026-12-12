import { DEG } from '@roman-explorer/data/skycells.constants';

// A gnomonic projection blows up toward 90 degrees from its centre, so anything past this is out of range.
export const MAX_RADIUS_DEG = 80;
// Cosine of that radius: a point with a smaller dot product with the centre is out of range.
export const MIN_COS = Math.cos(MAX_RADIUS_DEG * DEG);
// Skycells are 4.6' (0.077 deg) across; the cap pre-filter pads by this much so it never drops a real overlap.
export const CAP_MARGIN_DEG = 2;
// Hover/click ask "which skycell is under this point" as a polygon this small (degrees).
export const POINT_PROBE_RADIUS_DEG = 1e-6;
