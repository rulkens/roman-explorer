/** Most hp ranges one request may carry; also bounds the SQL built from them. */
export const MAX_RANGES = 128;
/** Skycells above this count answer `tooWide`; the client then keeps the MOC only. */
export const ROW_CAP = 5000;
export const CACHE_CONTROL = 'public, max-age=300';
