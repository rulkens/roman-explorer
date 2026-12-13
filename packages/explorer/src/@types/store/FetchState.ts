import type { FetchStatus } from '../skycells/FetchStatus';

/**
 * The status of one stream of skycell fetches.
 * `error` holds the failure message, non-null only when `status` is 'error'.
 */
export type FetchState = { status: FetchStatus; error: string | null };
