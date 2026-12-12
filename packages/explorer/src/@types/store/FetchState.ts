import type { FetchStatus } from '../skycells/FetchStatus';

export type FetchState = { status: FetchStatus; error: string | null };
