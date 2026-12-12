import type { ReactNode } from 'react';
import type { FilterCoverage } from '../../../@types/selection/FilterCoverage';
import styles from './CoverageLine.module.css';

export type CoverageLineProps = {
    readonly coverage: FilterCoverage[];
    readonly skycellCount: number;
};

/** A filter on only some of the skycells carries its count (`F146·4`); one on all stays bare. */
function CoverageLine({ coverage, skycellCount }: CoverageLineProps): ReactNode {
    return (
        <ul className={styles.root} aria-label="Filters observed">
            {coverage.map(({ filter, count }) => (
                <li key={filter} className={styles.filter}>
                    {count < skycellCount ? `${filter}·${count}` : filter}
                </li>
            ))}
        </ul>
    );
}

export default CoverageLine;
