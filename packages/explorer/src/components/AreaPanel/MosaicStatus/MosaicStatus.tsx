import type { CSSProperties, ReactNode } from 'react';
import Button from '@roman-explorer/shared/components/common/Button/Button';
import type { MosaicState } from '../../../@types/store/MosaicState';
import { MAX_FLOAT_SKYCELLS, MAX_MOSAIC_SKYCELLS } from '../../../utils/mosaic/mosaic.constants';
import {
    LOST_TEXT,
    NO_DEV_SERVER_TEXT,
    PROGRESS_LABEL,
    RESTART_LABEL,
    RETRY_LABEL,
    cappedText,
    failedText,
    loadingText,
    previewsOnlyText,
} from './MosaicStatus.constants';
import styles from './MosaicStatus.module.css';

/**
 * Props of the mosaic's progress line in the area panel.
 * `skycellCount` is the selection's size, quoted when the mosaic is capped.
 */
export type MosaicStatusProps = {
    readonly mosaic: MosaicState;
    readonly skycellCount: number;
    /** A production build has no float-tile middleware, so it only ever shows previews. */
    readonly devServer: boolean;
    readonly onRetry: () => void;
    readonly onRestart: () => void;
};

function MosaicStatus({
    mosaic,
    skycellCount,
    devServer,
    onRetry,
    onRestart,
}: MosaicStatusProps): ReactNode {
    const { status, done, total, failed, gpu } = mosaic;
    const loading = status === 'loading';
    const fraction = loading && total > 0 ? done / total : 0;
    const previewsOnly = devServer ? previewsOnlyText(MAX_FLOAT_SKYCELLS) : NO_DEV_SERVER_TEXT;
    const note = (key: string, text: string, action?: ReactNode) => (
        <p key={key} className={styles.text} role="status">
            {text}
            {action}
        </p>
    );
    const notes = [
        status === 'capped' && note('capped', cappedText(MAX_MOSAIC_SKYCELLS, skycellCount)),
        status === 'previewsOnly' && note('previewsOnly', previewsOnly),
        failed > 0 &&
            note(
                'failed',
                failedText(failed),
                <Button variant="ghost" onClick={onRetry}>
                    {RETRY_LABEL}
                </Button>,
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
    // While shown, counter and bar stay laid out, so a build ending beside a note does not jump; each
    // note is its own line. The counter changes up to 64 times a build, so it is not a live region:
    // the bar carries progress, status speaks the note.
    if (!loading && notes.length === 0) return null;
    return (
        <div className={styles.root}>
            <p className={styles.text} aria-hidden="true">
                {loading && loadingText(done, total)}
            </p>
            <div
                className={styles.track}
                data-active={loading}
                role="progressbar"
                aria-label={PROGRESS_LABEL}
                aria-valuemin={0}
                aria-valuemax={total}
                aria-valuenow={done}
            >
                <div className={styles.fill} style={{ '--progress': fraction } as CSSProperties} />
            </div>
            {notes}
        </div>
    );
}

export default MosaicStatus;
