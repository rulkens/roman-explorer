import type { DiskStatus } from './DiskStatus';

/** `reason` is the server's plain-text answer, kept only with 'failed'. */
export type DiskStatusChange = { status: DiskStatus; reason?: string };
