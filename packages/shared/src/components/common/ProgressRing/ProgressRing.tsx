/**
 * ProgressRing — a 16 px ring: an arc that fills while a task runs,
 * a check when it is done, a "!" when it failed.
 *
 * The arc's length comes from the `--progress` custom property (0–1), so the CSS
 * transition animates it. Focusable so a tip around it opens from the keyboard.
 */

import type { CSSProperties, ReactNode } from 'react';
import type { ProgressStatus } from '../../../@types/progress/ProgressStatus';
import cx from 'classnames';
import styles from './ProgressRing.module.css';

/**
 * ProgressRing's props: how far along (`fraction`), which state it is in (`status`),
 * its accessible `name`, and the text a screen reader gets (`label`).
 */
export type ProgressRingProps = {
    readonly fraction: number; // 0–1
    readonly status: ProgressStatus;
    /** What is progressing (aria-label): a progressbar needs a name. */
    readonly name: string;
    /** aria-valuetext, e.g. the tooltip text. */
    readonly label: string;
};

function ProgressRing({ fraction, status, name, label }: ProgressRingProps): ReactNode {
    const clamped = Math.min(1, Math.max(0, fraction));
    return (
        <span
            className={cx(styles.root, styles[status])}
            style={{ '--progress': clamped } as CSSProperties}
            role="progressbar"
            aria-label={name}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(clamped * 100)}
            aria-valuetext={label}
            tabIndex={0}
        >
            <svg className={styles.svg} viewBox="0 0 16 16" aria-hidden="true">
                <circle className={styles.track} cx="8" cy="8" r="6" />
                {/* Pending can hold a partial mean: coadds past the stage while another waits its turn. */}
                {(status === 'running' || status === 'pending') && clamped > 0 && (
                    <circle className={styles.arc} cx="8" cy="8" r="6" pathLength="100" />
                )}
                {status === 'done' && <path className={styles.mark} d="M5 8.5l2 2 4-4.5" />}
                {status === 'failed' && <path className={styles.mark} d="M8 4.5v4.5M8 11.5v.5" />}
            </svg>
        </span>
    );
}

export default ProgressRing;
