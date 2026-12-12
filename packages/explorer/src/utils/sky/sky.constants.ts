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
/** Outlines and hit-tests reach this far past the view radius, so a skycell straddling the edge stays whole. */
export const OUTLINE_VIEW_MARGIN_DEG = 2 * SKYCELL_RADIUS_DEG;
/** Where the coverage MOC has faded out completely once the view's skycells are loaded. */
export const COVERAGE_GONE_RADIUS_DEG = OUTLINE_MAX_RADIUS_DEG / 2;
/** Field-of-view bounds a link may ask for: 1 arcsec to the whole sky (Aladin's own start). */
export const MIN_LINK_FOV_DEG = 1 / 3600;
export const MAX_LINK_FOV_DEG = 360;
/** Hover and click ask "which skycell is under this point" as a polygon this small (degrees). */
export const POINT_PROBE_RADIUS_DEG = 1e-6;

/**
 * Address-bar precision. 4 decimals of ra/dec is 0.36 arcsec, under the screen pixel even at the
 * deepest zoom; 3 significant figures of fov keeps the zoom within 0.5 percent and the link short.
 */
/** Hash params that make a view link: all three of the first are required, rot is optional. */
export const VIEW_HASH_REQUIRED_KEYS = ['ra', 'dec', 'fov'] as const;
export const VIEW_HASH_ROTATION_KEY = 'rot';
export const VIEW_HASH_COORD_DECIMALS = 4;
export const VIEW_HASH_FOV_SIGNIFICANT_DIGITS = 3;
/** 0.1 deg of rotation moves the edge of a 1200 px wide view by 1 px; finer is invisible. A rotation that rounds to 0 is left out of the link. */
export const VIEW_HASH_ROTATION_DECIMALS = 1;
