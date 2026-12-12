import { HP_ORDER } from '@roman-explorer/data/skycells.constants';

/** Most hp ranges one request may carry; also bounds the SQL built from them. */
export const MAX_RANGES = 128;
/** Skycells above this count answer `tooWide`; the client then keeps the MOC only. */
export const ROW_CAP = 5000;
export const CACHE_CONTROL = 'public, max-age=300';
/** Number of order-HP_ORDER healpix cells on the sky; a range may not reach past it. */
export const HP_COUNT = 12 * 4 ** HP_ORDER;
/** One `a-b` range of the `hp` query parameter. */
export const HP_RANGE_PATTERN = /^(\d+)-(\d+)$/;
/** The one route the worker serves; the explorer fetches it through Vite's `/api` proxy. */
export const SKYCELLS_PATH = '/api/skycells';
/** Query parameter carrying the `a-b,c-d` healpix ranges. */
export const HP_PARAM = 'hp';
