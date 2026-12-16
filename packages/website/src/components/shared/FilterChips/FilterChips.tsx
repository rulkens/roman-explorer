import type { CSSProperties } from 'react';
import { filterHue } from '../../../utils/filters/filterHue';
import styles from './FilterChips.module.css';

/**
 * The optical elements a program or field used, as small chips in the given order.
 * An imaging filter carries the explorer's hue for it as a dot; GRISM, PRISM and DARK have none.
 */
export type FilterChipsProps = { elements: readonly string[]; label: string };

function FilterChips({ elements, label }: FilterChipsProps) {
    return (
        <ul className={styles.root} aria-label={label}>
            {elements.map((element) => {
                const hue = filterHue(element);
                return (
                    <li
                        key={element}
                        className={hue === null ? styles.plain : styles.filter}
                        style={{ '--chip-hue': hue ?? undefined } as CSSProperties}
                    >
                        {element}
                    </li>
                );
            })}
        </ul>
    );
}

export default FilterChips;
