import type { CSSProperties, ReactNode } from 'react';
import cx from 'classnames';
import Button from '@roman-explorer/shared/components/common/Button/Button';
import type { ExportJobState } from '../../../../@types/mosaic/export/ExportJobState';
import { exportPercent } from '../../../../utils/mosaic/export/view/exportPercent';
import { exportProgressText } from '../../../../utils/mosaic/export/view/exportProgressText';
import { FINISHING_TEXT } from '../../../../utils/mosaic/export/view/exportView.constants';
import {
    CANCEL_LABEL,
    CANCELLED_TEXT,
    DONE_TEXT,
    FAILED_FIX,
    OPENING_TEXT,
    PROGRESS_LABEL,
} from './ExportJob.constants';
import styles from './ExportJob.module.css';

/**
 * Props of the export's state line: opening, then progress with Cancel while it runs, finishing, then what it
 * ended as.
 * Cancel arms at `running`: the opens before it cannot be interrupted.
 */
export type ExportJobProps = {
    readonly job: ExportJobState;
    readonly onCancel: () => void;
};

function ExportJob({ job, onCancel }: ExportJobProps): ReactNode {
    switch (job.kind) {
        case 'idle':
            return null;
        case 'opening':
            return (
                <p className={cx(styles.root, styles.text)} role="status">
                    {OPENING_TEXT}
                </p>
            );
        case 'running': {
            // The bar follows the line: the coadds ready while they build, then the tiles.
            const preparing = job.ready < job.coadds;
            const now = preparing ? job.ready : job.done;
            const of = preparing ? job.coadds : job.total;
            const percent = exportPercent(now, of);
            return (
                <div className={styles.root}>
                    <p className={styles.text} role="status">
                        {exportProgressText(job)}
                    </p>
                    <div
                        className={styles.track}
                        role="progressbar"
                        aria-label={PROGRESS_LABEL}
                        aria-valuemin={0}
                        aria-valuemax={of}
                        aria-valuenow={now}
                    >
                        <div
                            className={styles.fill}
                            style={{ '--progress': percent / 100 } as CSSProperties}
                        />
                    </div>
                    <Button className={styles.button} onClick={onCancel} autoFocus>
                        {CANCEL_LABEL}
                    </Button>
                </div>
            );
        }
        case 'finishing':
            return (
                <p className={cx(styles.root, styles.text)} role="status">
                    {FINISHING_TEXT[job.delivery]}
                </p>
            );
        case 'done':
            return (
                <p className={cx(styles.root, styles.text)} role="status">
                    {DONE_TEXT[job.delivery](job.files, job.target)}
                </p>
            );
        case 'cancelled':
            return (
                <p className={cx(styles.root, styles.text)} role="status">
                    {CANCELLED_TEXT}
                </p>
            );
        case 'failed':
            return (
                <p className={cx(styles.root, styles.failed)} role="alert">
                    {job.message} {FAILED_FIX}
                </p>
            );
    }
}

export default ExportJob;
