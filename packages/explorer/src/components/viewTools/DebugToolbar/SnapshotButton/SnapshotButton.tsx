import type { ReactNode } from 'react';
import IconButton from '@roman-explorer/shared/components/common/IconButton/IconButton';
import CameraIcon from '@roman-explorer/shared/components/icons/CameraIcon/CameraIcon';
import type { SnapshotStatus } from '../../../../@types/store/snapshot/SnapshotStatus';
import { SNAPSHOT_ICON_SIZE, SNAPSHOT_LABEL, snapshotStatusText } from './SnapshotButton.constants';
import styles from './SnapshotButton.module.css';

/**
 * Props of the dev-only "Snapshot for Claude" icon button: the last snapshot's status and the click.
 */
export type SnapshotButtonProps = {
    readonly status: SnapshotStatus;
    readonly onSnapshot: () => void;
};

/**
 * The camera's lens turns into a check once saved and a red cross on failure; the status text is in the
 * tooltip under the label and spoken by a hidden live region, so the header row never grows.
 */
function SnapshotButton({ status, onSnapshot }: SnapshotButtonProps): ReactNode {
    const failed = status.kind === 'failed' || status.kind === 'unreachable';
    const text = snapshotStatusText(status);
    return (
        <span className={styles.root}>
            <IconButton
                label={SNAPSHOT_LABEL}
                title={text ? `${SNAPSHOT_LABEL}\n${text}` : SNAPSHOT_LABEL}
                onClick={onSnapshot}
                disabled={status.kind === 'saving'}
            >
                <span className={failed ? styles.failedIcon : styles.icon}>
                    <CameraIcon
                        size={SNAPSHOT_ICON_SIZE}
                        mark={failed ? 'cross' : status.kind === 'saved' ? 'check' : undefined}
                    />
                </span>
            </IconButton>
            {failed ? (
                <span key="error" className={styles.liveRegion} role="alert">
                    {text}
                </span>
            ) : (
                <span key="status" className={styles.liveRegion} role="status">
                    {text}
                </span>
            )}
        </span>
    );
}

export default SnapshotButton;
