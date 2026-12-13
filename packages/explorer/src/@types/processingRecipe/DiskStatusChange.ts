import type { DiskStatus } from './DiskStatus';

/**
 * The outcome of one processing recipe write to the dev server's disk, as the save saga reports it.
 * `reason` is the server's plain-text answer, kept only with 'failed'.
 */
export type DiskStatusChange = { status: DiskStatus; reason?: string };
