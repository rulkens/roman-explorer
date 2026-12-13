/**
 * FilterColours — the fixed colour mode's swatch per mixed filter, a native colour input
 * each, so the system picker (and its keyboard handling) comes with the browser.
 */

import type { ReactNode } from 'react';
import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import { cssHex } from '../../../utils/color/css/cssHex';
import { fromCssHex } from '../../../utils/color/css/fromCssHex';
import { NO_COLOUR, swatchLabel } from './FilterColours.constants';
import styles from './FilterColours.module.css';

/**
 * Props of the fixed colour mode's swatches, one per filter in `filters`.
 * `colours` are sRGB 0-1 by filter; a filter missing from it shows `NO_COLOUR`.
 */
export type FilterColoursProps = {
    readonly label: string;
    readonly filters: FilterId[];
    readonly colours: Record<FilterId, Vec3>;
    readonly onChange: (filter: FilterId, colour: Vec3) => void;
};

function FilterColours({ label, filters, colours, onChange }: FilterColoursProps): ReactNode {
    return (
        <div className={styles.root} role="group" aria-label={label}>
            <span className={styles.label}>{label}</span>
            <div className={styles.swatches}>
                {filters.map((filter) => (
                    <label key={filter} className={styles.swatch}>
                        <input
                            type="color"
                            className={styles.input}
                            aria-label={swatchLabel(filter)}
                            value={cssHex(colours[filter] ?? NO_COLOUR)}
                            onChange={(event) => onChange(filter, fromCssHex(event.target.value))}
                        />
                        {filter}
                    </label>
                ))}
            </div>
        </div>
    );
}

export default FilterColours;
