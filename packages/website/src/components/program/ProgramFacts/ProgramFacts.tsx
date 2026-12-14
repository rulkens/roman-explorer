import type { Program } from '@roman-explorer/data/@types/programs/Program';
import { formatArea } from '../../../utils/format/formatArea';
import { formatDateRange } from '../../../utils/format/formatDateRange';
import FilterChips from '../../shared/FilterChips/FilterChips';
import styles from './ProgramFacts.module.css';

/**
 * A program's numbers as a list of terms: dates, visits, exposures, sky, filters, and the PI,
 * category and commissioning activity when the record has them.
 */
export type ProgramFactsProps = { program: Program };

function ProgramFacts({ program }: ProgramFactsProps) {
    const count = (n: number) => n.toLocaleString('en-GB');
    return (
        <dl className={styles.root}>
            <div className={styles.fact}>
                <dt className={styles.term}>Observed</dt>
                <dd className={styles.figure}>
                    {formatDateRange(program.firstDate, program.lastDate)}
                </dd>
            </div>
            <div className={styles.fact}>
                <dt className={styles.term}>Visits</dt>
                <dd className={styles.figure}>{count(program.visits)}</dd>
            </div>
            <div className={styles.fact}>
                <dt className={styles.term}>Exposures</dt>
                <dd className={styles.figure}>{count(program.exposures)}</dd>
            </div>
            <div className={styles.fact}>
                <dt className={styles.term}>Sky area</dt>
                <dd className={styles.figure}>
                    {formatArea(program.areaDeg2)} in {count(program.skycells)} skycells
                </dd>
            </div>
            <div className={styles.wide}>
                <dt className={styles.term}>Filters</dt>
                <dd>
                    <FilterChips elements={program.elements} label="Filters" />
                </dd>
            </div>
            {program.pi !== null && (
                <div className={styles.fact}>
                    <dt className={styles.term}>Principal investigator</dt>
                    <dd>{program.pi}</dd>
                </div>
            )}
            {program.category !== null && (
                <div className={styles.fact}>
                    <dt className={styles.term}>Category</dt>
                    <dd>{program.category}</dd>
                </div>
            )}
            {program.car !== null && (
                <div className={styles.fact}>
                    <dt className={styles.term}>Commissioning activity</dt>
                    <dd className={styles.figure}>{program.car}</dd>
                </div>
            )}
        </dl>
    );
}

export default ProgramFacts;
