import type { CSSProperties, ReactNode } from 'react';
import type { MosaicState } from '../../../@types/store/MosaicState';
import { MAX_MOSAIC_SKYCELLS } from '../../../utils/mosaic/mosaic.constants';
import { PROGRESS_LABEL, cappedText, failedText, loadingText } from './MosaicStatus.constants';
import styles from './MosaicStatus.module.css';

/**
 * Props of the mosaic's progress line in the area panel.
 * `skycellCount` is the selection's size, quoted when the mosaic is capped.
 */
export type MosaicStatusProps = {
    readonly mosaic: MosaicState;
    readonly skycellCount: number;
};

function MosaicStatus({ mosaic, skycellCount }: MosaicStatusProps): ReactNode {
    const { status, done, total, failed } = mosaic;
    const loading = status === 'loading';
    const fraction = loading && total > 0 ? done / total : 0;
    const note = [
        status === 'capped' && cappedText(MAX_MOSAIC_SKYCELLS, skycellCount),
        failed > 0 && failedText(failed),
    ]
        .filter(Boolean)
        .join(' · ');
    // Counter and bar are always laid out, so the panel does not jump when a build starts or ends;
    // the note (capped, failures) is its own line and stays once shown. The counter changes up to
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
            {note && (
                <p className={styles.text} role="status">
                    {note}
                </p>
            )}
        </div>
    );
}

export default MosaicStatus;
