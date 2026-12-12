import type { CSSProperties, ReactNode } from 'react';
import { filterCountColor } from '../../utils/skycells/filterCountColor';
import { LEGEND_COUNTS, LEGEND_TITLE } from './FilterCountLegend.constants';
import styles from './FilterCountLegend.module.css';

function FilterCountLegend(): ReactNode {
    return (
        <section className={styles.root} aria-label={LEGEND_TITLE}>
            <h2 className={styles.heading}>{LEGEND_TITLE}</h2>
            <ol className={styles.ramp}>
                {LEGEND_COUNTS.map((count) => (
                    <li key={count} className={styles.step}>
                        <span
                            className={styles.swatch}
                            style={{ '--swatch': filterCountColor(count) } as CSSProperties}
                        />
                        <span className={styles.count}>{count}</span>
                    </li>
                ))}
            </ol>
        </section>
    );
}

export default FilterCountLegend;
