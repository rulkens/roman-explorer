/** Radians per degree. */
export const DEG = Math.PI / 180;
/** Skycells are 4.6' across; half the diagonal, so a disc reaches every cell it touches. */
export const SKYCELL_RADIUS_DEG = 0.055;
/**
 * Largest view radius (degrees, half the diagonal) that fetches and outlines skycells. Chosen with
 * the API's ROW_CAP: the densest field (292.35, +44.59) holds about 5,000 skycells within 1.5 deg,
 * so any view up to here fits under the cap. Above it the coverage MOC shows instead.
 */
export const OUTLINE_MAX_RADIUS_DEG = 1.5;
export const VIEW_DEBOUNCE_MS = 250;
