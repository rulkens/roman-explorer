import type { ReactNode } from 'react';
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
    const parts = [
        status === 'capped' && cappedText(MAX_MOSAIC_SKYCELLS, skycellCount),
        status === 'loading' && loadingText(done, total),
        failed > 0 && failedText(failed),
    ].filter(Boolean);
    if (parts.length === 0) return null;
    return (
        <p className={styles.root} role="status">
            {parts.join(' · ')}
        </p>
    );
}

export default MosaicStatus;
