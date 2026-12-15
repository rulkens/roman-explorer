import type { CSSProperties, ReactNode } from 'react';
import Button from '@roman-explorer/shared/components/common/Button/Button';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { ExportJobState } from '../../../../@types/mosaic/export/ExportJobState';
import {
    CANCEL_LABEL,
    CANCELLED_TEXT,
    FAILED_FIX,
    PROGRESS_LABEL,
    SAVING_TEXT,
    savedText,
    writingText,
} from './ExportJob.constants';
import styles from './ExportJob.module.css';

/**
 * Props of the export's state line: progress with Cancel while it runs, then what it ended as.
 * `band` is the band being written and how many there are, null where that is not known.
 */
export type ExportJobProps = {
    readonly job: ExportJobState;
    readonly band: Vec2 | null;
    readonly onCancel: () => void;
};

function ExportJob({ job, band, onCancel }: ExportJobProps): ReactNode {
    switch (job.kind) {
        case 'idle':
            return null;
        case 'running': {
            const fraction = job.total > 0 ? job.done / job.total : 0;
            const percent = Math.floor(fraction * 100);
            return (
                <div className={styles.root}>
                    <p className={styles.text} role="status">
                        {job.done === job.total ? SAVING_TEXT : writingText(band, percent)}
                    </p>
                    <div
                        className={styles.track}
                        role="progressbar"
                        aria-label={PROGRESS_LABEL}
                        aria-valuemin={0}
                        aria-valuemax={job.total}
                        aria-valuenow={job.done}
                    >
                        <div
                            className={styles.fill}
                            style={{ '--progress': fraction } as CSSProperties}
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
                <p className={styles.text} role="status">
                    {savedText(job.files.length, job.target)}
                </p>
            );
        case 'cancelled':
            return (
                <p className={styles.text} role="status">
                    {CANCELLED_TEXT}
                </p>
            );
        case 'failed':
            return (
                <p className={styles.failed} role="alert">
                    {job.message} {FAILED_FIX}
                </p>
            );
    }
}

export default ExportJob;
