/**
 * FilterNumbers — per-filter overrides of the normalise step, one row per mixed filter and one
 * column per field. Under each box the measured value reads dim, whatever is typed; a blank box
 * uses it, and "—" means the filter is not measured yet.
 */

import type { ReactNode } from 'react';
import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { FilterNormalise } from '@roman-explorer/shared/@types/processingRecipe/FilterNormalise';
import type { FieldSpec } from '../../../@types/processingRecipe/editor/FieldSpec';
import type { MeasuredRange } from '../../../@types/processingRecipe/MeasuredRange';
import { toThreeSignificant } from '../../../utils/processingRecipe/editor/toThreeSignificant';
import {
    FILTER_HEADING,
    OVERRIDE_HINT,
    UNMEASURED,
    overrideLabel,
} from './FilterNumbers.constants';
import styles from './FilterNumbers.module.css';

/**
 * Props of the normalise step's per-filter override table.
 * `specs` are its columns, `filters` its rows, `perFilter` the overrides typed so far.
 * `onChange` without a value clears that override.
 */
export type FilterNumbersProps = {
    readonly specs: Extract<FieldSpec, { type: 'filterNumbers' }>[];
    readonly filters: FilterId[];
    readonly perFilter: Record<FilterId, FilterNormalise>;
    /** Per filter with pooled stats; one without has not been measured yet. */
    readonly measured: Record<FilterId, MeasuredRange>;
    /** The step is idle: as its other number fields, the boxes are disabled. */
    readonly disabled?: boolean;
    readonly onChange: (filter: FilterId, field: keyof FilterNormalise, value?: number) => void;
};

function FilterNumbers({
    specs,
    filters,
    perFilter,
    measured,
    disabled = false,
    onChange,
}: FilterNumbersProps): ReactNode {
    if (filters.length === 0) return null;
    const readout = (value?: number) =>
        value === undefined ? UNMEASURED : toThreeSignificant(value);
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
                        // Gain has no measured value, so its dim line reads "—" too.
                        const range: FilterNormalise | undefined = measured[filter];
                        return (
                            <tr key={filter}>
                                <th scope="row" className={styles.filter}>
                                    {filter}
                                </th>
                                {specs.map(({ field, label, above = -Infinity }) => (
                                    <td key={field} className={styles.cell}>
                                        <input
                                            type="number"
                                            step="any"
                                            inputMode="decimal"
                                            className={styles.input}
                                            disabled={disabled}
                                            aria-label={overrideLabel(filter, label)}
                                            value={perFilter[filter]?.[field] ?? ''}
                                            onChange={({ target }) => {
                                                if (target.value === '') onChange(filter, field);
                                                // parseProcessingRecipe rejects a value at or below `above`: it never enters the processing recipe.
                                                else if (
                                                    Number.isFinite(target.valueAsNumber) &&
                                                    target.valueAsNumber > above
                                                )
                                                    onChange(filter, field, target.valueAsNumber);
                                            }}
                                        />
                                        <span className={styles.measured}>
                                            {readout(range?.[field])}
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
