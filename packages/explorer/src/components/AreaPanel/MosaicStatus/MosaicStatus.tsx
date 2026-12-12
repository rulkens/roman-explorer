import type { CSSProperties, ReactNode } from 'react';
import type { MosaicState } from '../../../@types/mosaic/MosaicState';
import { MAX_MOSAIC_SKYCELLS } from '../../../utils/mosaic/mosaic.constants';
import { cappedText, failedText, loadingText } from './MosaicStatus.constants';
import styles from './MosaicStatus.module.css';

export type MosaicStatusProps = {
    readonly mosaic: MosaicState;
    readonly skycellCount: number;
};

function MosaicStatus({ mosaic, skycellCount }: MosaicStatusProps): ReactNode {
    const { status, done, total, failed } = mosaic;
    const loading = status === 'loading';
    const parts = [
        status === 'capped' && cappedText(MAX_MOSAIC_SKYCELLS, skycellCount),
        loading && loadingText(done, total),
        failed > 0 && failedText(failed),
    ].filter(Boolean);
    const fraction = loading && total > 0 ? done / total : 0;
    // The row is always laid out, so the panel does not jump when a build starts or ends.
    return (
        <div className={styles.root}>
            <p className={styles.text} role="status">
                {parts.join(' · ')}
            </p>
            <div className={styles.track} data-active={loading} aria-hidden="true">
                <div className={styles.fill} style={{ '--progress': fraction } as CSSProperties} />
            </div>
        </div>
    );
}

export default MosaicStatus;
