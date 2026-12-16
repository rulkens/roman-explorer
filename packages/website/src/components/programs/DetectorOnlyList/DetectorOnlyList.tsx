import type { Program } from '@roman-explorer/data/@types/programs/Program';
import { formatDateRange } from '../../../utils/format/formatDateRange';
import styles from './DetectorOnlyList.module.css';

/**
 * The programs with no sky images (darks, focus sweeps, guiding tests), listed without pages so the
 * index still shows everything Roman did.
 */
export type DetectorOnlyListProps = { programs: readonly Program[] };

function DetectorOnlyList({ programs }: DetectorOnlyListProps) {
    return (
        <section className={styles.root} aria-labelledby="detector-only">
            <h2 id="detector-only" className={styles.heading}>
                Programs without sky images
            </h2>
            <p className={styles.lead}>
                Detector tests, darks, focus sweeps and guiding checks. They made no skycell images,
                so there is nothing to show on the sky.
            </p>
            <ul className={styles.list}>
                {programs.map((program) => (
                    <li key={program.id} className={styles.item}>
                        <span className={styles.number}>{program.id}</span>
                        <span>{program.title}</span>
                        <span className={styles.dates}>
                            {formatDateRange(program.firstDate, program.lastDate)}
                        </span>
                    </li>
                ))}
            </ul>
        </section>
    );
}

export default DetectorOnlyList;
