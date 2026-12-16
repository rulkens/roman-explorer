import type { CSSProperties, ReactNode } from 'react';
import Button from '@roman-explorer/shared/components/common/Button/Button';
import IconButton from '@roman-explorer/shared/components/common/IconButton/IconButton';
import ReloadIcon from '@roman-explorer/shared/components/icons/ReloadIcon/ReloadIcon';
import type { MosaicState } from '../../../@types/store/slices/MosaicState';
import { MAX_MOSAIC_SKYCELLS } from '../../../utils/mosaic/mosaic.constants';
import {
    LOST_TEXT,
    PROGRESS_LABEL,
    RESTART_LABEL,
    RETRY_ICON_SIZE,
    RETRY_LABEL,
    cappedText,
    failedText,
    loadingText,
} from './MosaicStatus.constants';
import styles from './MosaicStatus.module.css';

/**
 * Props of the mosaic's progress line in the area panel.
 * `skycellCount` is the selection's size, quoted when the mosaic is capped.
 */
export type MosaicStatusProps = {
    readonly mosaic: Pick<MosaicState, 'status' | 'gpu' | 'done' | 'total' | 'failed'>;
    readonly skycellCount: number;
    readonly onRetry: () => void;
    readonly onRestart: () => void;
};

function MosaicStatus({ mosaic, skycellCount, onRetry, onRestart }: MosaicStatusProps): ReactNode {
    const { status, done, total, failed, gpu } = mosaic;
    const loading = status === 'loading';
    const fraction = loading && total > 0 ? done / total : 0;
    const note = (key: string, text: string, action?: ReactNode) => (
        <p key={key} className={styles.text} role="status">
            {text}
            {action}
        </p>
    );
    const notes = [
        status === 'capped' && note('capped', cappedText(MAX_MOSAIC_SKYCELLS, skycellCount)),
        failed > 0 &&
            note(
                'failed',
                failedText(failed),
                <span className={styles.action}>
                    <IconButton label={RETRY_LABEL} title={RETRY_LABEL} onClick={onRetry}>
                        <ReloadIcon size={RETRY_ICON_SIZE} />
                    </IconButton>
                </span>,
            ),
        gpu === 'lost' &&
            note(
                'lost',
                LOST_TEXT,
                <Button variant="ghost" onClick={onRestart}>
                    {RESTART_LABEL}
                </Button>,
            ),
    ].filter(Boolean);
    // Nothing to show renders nothing, so the panel's footer collapses (PanelFooter hides when empty).
    // Counter and bar exist only while a build runs: once it ends, an empty row and an invisible bar
    // would leave dead space above the notes, so the footer shrinks once at the end. Each note is its
    // own line. The counter changes many times a build, so it is not a live region: the bar
    // carries progress, status speaks the note.
    if (!loading && notes.length === 0) return null;
    return (
        <div className={styles.root}>
            {loading && (
                <>
                    <p className={styles.text} aria-hidden="true">
                        {loadingText(done, total)}
                    </p>
                    <div
                        className={styles.track}
                        role="progressbar"
                        aria-label={PROGRESS_LABEL}
                        aria-valuemin={0}
                        aria-valuemax={total}
                        aria-valuenow={done}
                    >
                        <div
                            className={styles.fill}
                            style={{ '--progress': fraction } as CSSProperties}
                        />
                    </div>
                </>
            )}
            {notes}
        </div>
    );
}

export default MosaicStatus;
