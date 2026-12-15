import type { ReactNode } from 'react';
import type { ExportEstimate } from '../../../../../@types/mosaic/export/estimate/ExportEstimate';
import { exportProblemText } from '../../../../../utils/mosaic/export/view/exportProblemText';
import { formatBytes } from '../../../../../utils/mosaic/export/view/formatBytes';
import { FILES_LABEL, NAME_BREAK, TOTAL_LABEL } from './ExportFiles.constants';
import styles from './ExportFiles.module.css';

/**
 * Props of the files an export would write: each with its size, then the total.
 * The estimate's problem, if any, says beside them what is too big and what to change.
 */
export type ExportFilesProps = {
    readonly estimate: ExportEstimate;
};

function ExportFiles({ estimate }: ExportFilesProps): ReactNode {
    const { files, total, problem } = estimate;
    return (
        <section className={styles.root} aria-label={FILES_LABEL}>
            <ul className={styles.files}>
                {files.map(({ name, size }) => (
                    <li key={name} className={styles.file}>
                        <span className={styles.name}>
                            {name
                                .split(NAME_BREAK)
                                .flatMap((part, i) => [i > 0 && <wbr key={i} />, part])}
                        </span>
                        <span className={styles.size}>{formatBytes(size)}</span>
                    </li>
                ))}
                <li className={styles.total}>
                    <span>{TOTAL_LABEL}</span>
                    <span className={styles.size}>{formatBytes(total)}</span>
                </li>
            </ul>
            {problem && (
                <p className={styles.problem} role="status">
                    {exportProblemText(problem, estimate)}
                </p>
            )}
        </section>
    );
}

export default ExportFiles;
