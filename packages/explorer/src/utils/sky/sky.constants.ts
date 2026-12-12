/** Most ranges one /api/skycells request may carry; mirrors MAX_RANGES in packages/api. */
export const MAX_COVER_RANGES = 32;
/** Skycells are 4.6' across; half the diagonal, so a disc reaches every cell it touches. */
export const SKYCELL_RADIUS_DEG = 0.055;
/**
 * Largest view radius (degrees, half the diagonal) that fetches and outlines skycells. Above it
 * 49k polygons stall the 2D overlay and the API answers tooWide; the coverage MOC shows instead.
 */
export const OUTLINE_MAX_RADIUS_DEG = 3;
export const VIEW_DEBOUNCE_MS = 250;
