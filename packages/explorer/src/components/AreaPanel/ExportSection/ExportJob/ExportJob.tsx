import type { CSSProperties, ReactNode } from 'react';
import cx from 'classnames';
import Button from '@roman-explorer/shared/components/common/Button/Button';
import type { ExportJobState } from '../../../../@types/mosaic/export/ExportJobState';
import { exportPercent } from '../../../../utils/mosaic/export/view/exportPercent';
import { exportProgressText } from '../../../../utils/mosaic/export/view/exportProgressText';
import {
    CANCEL_LABEL,
    CANCELLED_TEXT,
    FAILED_FIX,
    OPENING_TEXT,
    PROGRESS_LABEL,
    savedText,
} from './ExportJob.constants';
import styles from './ExportJob.module.css';

/**
 * Props of the export's state line: opening, then progress with Cancel while it runs, then what it ended as.
 * Cancel arms at `running`: the opens before it cannot be interrupted. `building`: a level build is under way.
 */
export type ExportJobProps = {
    readonly job: ExportJobState;
    readonly building: boolean;
    readonly onCancel: () => void;
};

function ExportJob({ job, building, onCancel }: ExportJobProps): ReactNode {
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
            const { done, total } = job;
            const percent = exportPercent(done, total);
            return (
                <div className={styles.root}>
                    <p className={styles.text} role="status">
                        {exportProgressText(done, total, building)}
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
                            style={{ '--progress': percent / 100 } as CSSProperties}
                        />
                    </div>
                    <Button className={styles.button} onClick={onCancel} autoFocus>
                        {CANCEL_LABEL}
                    </Button>
                </div>
            );
        }
        case 'done':
            return (
                <p className={cx(styles.root, styles.text)} role="status">
                    {savedText(job.files.length, job.target)}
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
