/** Field-of-view bounds a link may ask for: 1 arcsec to the whole sky (Aladin's own start). */
export const MIN_LINK_FOV_DEG = 1 / 3600;
export const MAX_LINK_FOV_DEG = 360;

/** Hash params that make a view link: all three of the first are required, rot is optional. */
export const VIEW_HASH_REQUIRED_KEYS = ['ra', 'dec', 'fov'] as const;
export const VIEW_HASH_ROTATION_KEY = 'rot';
/**
 * Address-bar precision. 4 decimals of ra/dec is 0.36 arcsec, under the screen pixel even at the
 * deepest zoom; 3 significant figures of fov keeps the zoom within 0.5 percent and the link short.
 */
export const VIEW_HASH_COORD_DECIMALS = 4;
export const VIEW_HASH_FOV_SIGNIFICANT_DIGITS = 3;
/** 0.1 deg of rotation moves the edge of a 1200 px wide view by 1 px; finer is invisible. A rotation that rounds to 0 is left out of the link. */
export const VIEW_HASH_ROTATION_DECIMALS = 1;
