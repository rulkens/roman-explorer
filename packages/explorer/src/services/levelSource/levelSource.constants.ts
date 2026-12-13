/** Used when a 202 carries no usable Retry-After; the dev server sends 2. */
export const DEFAULT_RETRY_AFTER_S = 2;
/** Polls double from Retry-After up to this: a cold build takes 10–60 s, so waits stay a fraction of it. */
export const MAX_POLL_S = 16;
export const MS_PER_S = 1000;
export const BUILDING_STATUS = 202;
