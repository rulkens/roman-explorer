import type { ProgramListing } from '../../../@types/programs/ProgramListing';
import { formatArea } from '../../../utils/format/formatArea';
import { formatDateRange } from '../../../utils/format/formatDateRange';
import { programHref } from '../../../utils/links/programHref';
import FilterChips from '../../shared/FilterChips/FilterChips';
import styles from './ProgramRow.module.css';

/**
 * One program in the index: number, plain-words target (or title) as the link, its title under a
 * target, filters, dates and sky area. `data-url` is what the search matches against.
 */
export type ProgramRowProps = { listing: ProgramListing };

function ProgramRow({ listing: { program, target } }: ProgramRowProps) {
    const href = programHref(program.id);
    const fields = program.fields.length;
    return (
        <li className={styles.root} data-program-row data-url={href}>
            <span className={styles.number}>{program.id}</span>
            <div className={styles.name}>
                <a className={styles.link} href={href}>
                    {target ?? program.title}
                </a>
                {target !== null && <p className={styles.title}>{program.title}</p>}
            </div>
            <div className={styles.filters}>
                <FilterChips
                    elements={program.elements}
                    label={`Filters of program ${program.id}`}
                />
            </div>
            <span className={styles.dates}>
                {formatDateRange(program.firstDate, program.lastDate)}
            </span>
            <span className={styles.area}>
                {formatArea(program.areaDeg2)}
                {fields > 1 && `, ${fields} fields`}
            </span>
        </li>
    );
}

export default ProgramRow;
