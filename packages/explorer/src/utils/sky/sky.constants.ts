/** Skycells are 4.6' across; half the diagonal, so a disc reaches every cell it touches. */
export const SKYCELL_RADIUS_DEG = 0.055;
/**
 * Largest view radius (degrees, half the diagonal) that fetches and outlines skycells; above it
 * the coverage MOC shows instead. Chosen with the API's ROW_CAP (5,000): the densest field
 * (292.35, +44.59) holds 2,450 skycells within 2 deg, and no view centred on 515 sampled
 * skycells answered tooWide at 2 deg (144 of 515 did at 3 deg). Drawing them costs no
 * measurable frame time.
 */
export const OUTLINE_MAX_RADIUS_DEG = 2;
export const VIEW_DEBOUNCE_MS = 250;
/** Pad on a first-corner distance test (view, hit-test, box): a corner is at most one diagonal (0.108 deg) from any point of its cell, so a skycell straddling the edge stays whole. */
export const OUTLINE_VIEW_MARGIN_DEG = 2 * SKYCELL_RADIUS_DEG;
/** Where the coverage MOC has faded out completely once the view's skycells are loaded. */
export const COVERAGE_GONE_RADIUS_DEG = OUTLINE_MAX_RADIUS_DEG / 2;
