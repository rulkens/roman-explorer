import type { ReactNode } from 'react';
import Button from '@roman-explorer/shared/components/common/Button/Button';
import type { SnapshotStatus } from '../../../../@types/store/snapshot/SnapshotStatus';
import { SNAPSHOT_LABEL, snapshotStatusText } from './SnapshotButton.constants';
import styles from './SnapshotButton.module.css';

/**
 * Props of the dev-only "Snapshot for Claude" button: the last snapshot's status, shown under it, and the click.
 */
export type SnapshotButtonProps = {
    readonly status: SnapshotStatus;
    readonly onSnapshot: () => void;
};

/** The status line is always there, two lines high, so the button never moves when it fills. */
function SnapshotButton({ status, onSnapshot }: SnapshotButtonProps): ReactNode {
    const failed = status.kind === 'failed' || status.kind === 'unreachable';
    return (
        <div className={styles.root}>
            <Button onClick={onSnapshot} disabled={status.kind === 'saving'}>
                {SNAPSHOT_LABEL}
            </Button>
            {failed ? (
                <p key="error" className={styles.error} role="alert">
                    {snapshotStatusText(status)}
                </p>
            ) : (
                <p key="status" className={styles.status} role="status">
                    {snapshotStatusText(status)}
                </p>
            )}
        </div>
    );
}

export default SnapshotButton;
