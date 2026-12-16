import type { SnapshotStatus } from '../../../../@types/store/snapshot/SnapshotStatus';

export const SNAPSHOT_LABEL = 'Snapshot for Claude';
export const SNAPSHOT_ICON_SIZE = 16;

/** What each status says in the live region and the tooltip; idle says nothing. */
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
