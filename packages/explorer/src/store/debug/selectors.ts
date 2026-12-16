import type { SnapshotStatus } from '../../@types/store/snapshot/SnapshotStatus';
import type { RootState } from '../../@types/store/RootState';

export function selectDebugOpen({ debug }: RootState): boolean {
    return debug.open;
}

export function selectSnapshotStatus({ debug }: RootState): SnapshotStatus {
    return debug.snapshot;
}
