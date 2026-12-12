import type { ReactNode } from 'react';
import type { FilterCoverage } from '../../../@types/selection/FilterCoverage';
import { coverageLabel } from '../../../utils/selection/coverageLabel';
import styles from './CoverageLine.module.css';

export type CoverageLineProps = {
    readonly coverage: FilterCoverage[];
    readonly skycellCount: number;
};

function CoverageLine({ coverage, skycellCount }: CoverageLineProps): ReactNode {
    return (
        <ul className={styles.root} aria-label="Filters observed">
            {coverage.map(({ filter, count }) => (
                <li key={filter} className={styles.filter}>
                    {coverageLabel(filter, count, skycellCount)}
                </li>
            ))}
        </ul>
    );
}

export default CoverageLine;
