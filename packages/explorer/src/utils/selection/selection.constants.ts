// A gnomonic projection blows up toward 90 degrees from its centre, so anything past this is out of range.
export const MAX_RADIUS_DEG = 80;
// Skycells are about 0.1 deg across; the cap pre-filter pads by this much so it never drops a real overlap.
export const CAP_MARGIN_DEG = 2;
// Aladin gives a screen-pixel rectangle; this many samples per edge follow its curved sky outline.
export const EDGE_SAMPLES_PER_SIDE = 4;
// Hover/click ask "which skycell is under this point" as a polygon this small (degrees).
export const POINT_PROBE_RADIUS_DEG = 1e-6;
