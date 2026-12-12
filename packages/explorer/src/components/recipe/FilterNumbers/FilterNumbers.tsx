/**
 * FilterNumbers — per-filter overrides of the normalise step, one row per mixed filter and one
 * column per field. Under each box the value in use reads dim; a blank box means the measured
 * value, and "—" that the filter is not measured yet.
 */

import type { ReactNode } from 'react';
import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { FilterNormalise } from '@roman-explorer/shared/@types/recipe/FilterNormalise';
import type { FieldSpec } from '../../../@types/recipe/FieldSpec';
import type { LayerParams } from '../../../@types/overlay/LayerParams';
import { toThreeSignificant } from '../../../utils/recipe/toThreeSignificant';
import {
    FILTER_HEADING,
    OVERRIDE_HINT,
    UNMEASURED,
    overrideLabel,
} from './FilterNumbers.constants';
import styles from './FilterNumbers.module.css';

export type FilterNumbersProps = {
    readonly specs: Extract<FieldSpec, { type: 'filterNumbers' }>[];
    readonly filters: FilterId[];
    readonly perFilter: Record<FilterId, FilterNormalise>;
    readonly layers: LayerParams[];
    readonly onChange: (filter: FilterId, field: keyof FilterNormalise, value?: number) => void;
};

function FilterNumbers({
    specs,
    filters,
    perFilter,
    layers,
    onChange,
}: FilterNumbersProps): ReactNode {
    if (filters.length === 0) return null;
    return (
        <div className={styles.root}>
            <table className={styles.table}>
                <thead>
                    <tr>
                        <th className={styles.head}>{FILTER_HEADING}</th>
                        {specs.map(({ field, label }) => (
                            <th key={field} className={styles.head}>
                                {label}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {filters.map((filter) => {
                        const layer = layers.find((l) => l.filter === filter);
                        return (
                            <tr key={filter}>
                                <th scope="row" className={styles.filter}>
                                    {filter}
                                </th>
                                {specs.map(({ field, label }) => (
                                    <td key={field} className={styles.cell}>
                                        <input
                                            type="number"
                                            step="any"
                                            inputMode="decimal"
                                            className={styles.input}
                                            aria-label={overrideLabel(filter, label)}
                                            value={perFilter[filter]?.[field] ?? ''}
                                            onChange={({ target }) => {
                                                if (target.value === '') onChange(filter, field);
                                                else if (Number.isFinite(target.valueAsNumber))
                                                    onChange(filter, field, target.valueAsNumber);
                                            }}
                                        />
                                        <span className={styles.inUse}>
                                            {layer?.measured
                                                ? toThreeSignificant(layer[field])
                                                : UNMEASURED}
                                        </span>
                                    </td>
                                ))}
                            </tr>
                        );
                    })}
                </tbody>
            </table>
            <p className={styles.hint}>{OVERRIDE_HINT}</p>
        </div>
    );
}

export default FilterNumbers;
