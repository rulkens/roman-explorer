/** The base view's pixel is at most σ / LOCAL_CONTRAST_TAPS, so the Gaussian spans enough taps to stay smooth... */
export const LOCAL_CONTRAST_TAPS = 4;
/** ...and at least LOCAL_CONTRAST_MIN_PX screen pixels, so the base never costs more than a quarter of the screen. */
export const LOCAL_CONTRAST_MIN_PX = 2;
/** The base view extends this many σ past every screen edge, and the blur reaches as far: an edge pixel's base is
 * real sky, never a clamp. */
export const LOCAL_CONTRAST_PAD_SIGMAS = 3;
/** The base view's size rounds up to a multiple of this many base pixels, so its targets are rebuilt once every few
 * dozen zoom frames rather than on each one; the pad grows by at most half of it per side. */
export const LOCAL_CONTRAST_SIZE_STEP = 64;
export const ARCSEC_PER_DEG = 3600;
