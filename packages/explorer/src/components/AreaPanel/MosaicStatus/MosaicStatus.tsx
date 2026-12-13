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
    // Counter and bar are always laid out, so the panel does not jump when a build starts or ends;
    // each note (capped, failures) is its own line and stays once shown. The counter changes up to
    // 64 times a build, so it is not a live region: the bar carries progress, status speaks the note.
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
            {status === 'capped' && (
                <p className={styles.text} role="status">
                    {cappedText(MAX_MOSAIC_SKYCELLS, skycellCount)}
                </p>
            )}
            {status === 'previewsOnly' && (
                <p className={styles.text} role="status">
                    {previewsOnly}
                </p>
            )}
            {failed > 0 && (
                <p className={styles.text} role="status">
                    {failedText(failed)}
                    <Button variant="ghost" onClick={onRetry}>
                        {RETRY_LABEL}
                    </Button>
                </p>
            )}
            {gpu === 'lost' && (
                <p className={styles.text} role="status">
                    {LOST_TEXT}
                    <Button variant="ghost" onClick={onRestart}>
                        {RESTART_LABEL}
                    </Button>
                </p>
            )}
        </div>
    );
}

export default MosaicStatus;
