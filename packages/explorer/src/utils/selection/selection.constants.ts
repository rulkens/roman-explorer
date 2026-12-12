// Skycells are 4.6' (0.077 deg) across; the cap pre-filter pads by this much so it never drops a real overlap.
export const CAP_MARGIN_DEG = 2;
// Hover/click ask "which skycell is under this point" as a polygon this small (degrees).
export const POINT_PROBE_RADIUS_DEG = 1e-6;
