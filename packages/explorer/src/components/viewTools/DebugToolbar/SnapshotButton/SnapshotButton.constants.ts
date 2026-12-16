import type { SnapshotStatus } from '../../../../@types/store/snapshot/SnapshotStatus';

export const SNAPSHOT_LABEL = 'Snapshot for Claude';

/** What each status says under the button; idle says nothing. */
export const snapshotStatusText = (status: SnapshotStatus): string => {
    switch (status.kind) {
        case 'idle':
            return '';
        case 'saving':
            return 'Saving…';
        case 'saved':
            return `Saved ${status.path}`;
        case 'failed':
            return `Not saved: ${status.reason}`;
        case 'unreachable':
            return 'Not saved: dev server unreachable';
    }
};
