/** Skycells are 4.6' across; half the diagonal, so a disc reaches every cell it touches. */
export const SKYCELL_RADIUS_DEG = 0.055;
/**
 * Largest view radius (degrees, half the diagonal) that fetches and outlines skycells. Chosen with
 * the API's ROW_CAP: the densest field (292.35, +44.59) holds about 5,000 skycells within 1.5 deg,
 * so any view up to here fits under the cap. Above it the coverage MOC shows instead.
 */
export const OUTLINE_MAX_RADIUS_DEG = 1.5;
export const VIEW_DEBOUNCE_MS = 250;
/** Outlines and hit-tests reach this far past the view radius, so a skycell straddling the edge stays whole. */
export const OUTLINE_VIEW_MARGIN_DEG = 2 * SKYCELL_RADIUS_DEG;
/** Where the coverage MOC has faded out completely once the view's skycells are loaded. */
export const COVERAGE_GONE_RADIUS_DEG = OUTLINE_MAX_RADIUS_DEG / 2;
/** Field-of-view bounds a link may ask for: 1 arcsec to the whole sky (Aladin's own start). */
export const MIN_LINK_FOV_DEG = 1 / 3600;
export const MAX_LINK_FOV_DEG = 360;
