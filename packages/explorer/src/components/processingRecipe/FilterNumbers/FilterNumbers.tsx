/**
 * FilterNumbers — per-filter overrides of the normalise step, one row per mixed filter and one
 * column per field. Each box's placeholder is the value it draws with while blank: the measured
 * sky or spread ("—" while the filter is not measured yet), or the gain of 1.
 */

import type { ReactNode } from 'react';
import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { FilterNormalise } from '@roman-explorer/shared/@types/processingRecipe/FilterNormalise';
import type { FieldSpec } from '../../../@types/processingRecipe/editor/FieldSpec';
import type { MeasuredRange } from '../../../@types/processingRecipe/MeasuredRange';
import { UNSET_GAIN } from '../../../utils/display/display.constants';
import { toThreeSignificant } from '../../../utils/processingRecipe/editor/toThreeSignificant';
import FilterNumberInput from './FilterNumberInput/FilterNumberInput';
import { FILTER_HEADING, UNMEASURED, overrideLabel } from './FilterNumbers.constants';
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
    const blankValue = (field: keyof FilterNormalise, range?: FilterNormalise) => {
        const value = field === 'gain' ? UNSET_GAIN : range?.[field];
        return value === undefined ? UNMEASURED : String(toThreeSignificant(value));
    };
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
                        const range: FilterNormalise | undefined = measured[filter];
                        return (
                            <tr key={filter}>
                                <th scope="row" className={styles.filter}>
                                    {filter}
                                </th>
                                {specs.map(({ field, label, above = -Infinity }) => (
                                    <td key={field} className={styles.cell}>
                                        <FilterNumberInput
                                            value={perFilter[filter]?.[field]}
                                            above={above}
                                            label={overrideLabel(filter, label)}
                                            placeholder={blankValue(field, range)}
                                            disabled={disabled}
                                            onChange={(value) => onChange(filter, field, value)}
                                        />
                                    </td>
                                ))}
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}

export default FilterNumbers;
