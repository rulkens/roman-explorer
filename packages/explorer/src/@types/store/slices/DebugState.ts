import type { SnapshotStatus } from '../snapshot/SnapshotStatus';

/**
 * Whether the debug toolbar is open, and where its last snapshot for Claude stands.
 * A key toggles it; a page opened on `#debug` starts with it open.
 */
export type DebugState = { open: boolean; snapshot: SnapshotStatus };
