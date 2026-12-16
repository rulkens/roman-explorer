/**
 * StepFields — an open step's body: a field for each registry spec the step carries, and one table
 * for its per-filter numbers. Which fields show follows the step's own keys, so
 * the colour step's mode decides whether a map shows.
 */

import cx from 'classnames';
import { useCallback } from 'react';
import type { ReactNode } from 'react';
import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { FilterNormalise } from '@roman-explorer/shared/@types/processingRecipe/FilterNormalise';
import type { Step } from '@roman-explorer/shared/@types/processingRecipe/Step';
import type { StepKind } from '@roman-explorer/shared/@types/processingRecipe/StepKind';
import type { StepDef } from '../../../@types/processingRecipe/StepDef';
import type { FieldSpec } from '../../../@types/processingRecipe/editor/FieldSpec';
import type { MeasuredRange } from '../../../@types/processingRecipe/MeasuredRange';
import { STEP_REGISTRY } from '../../../processingRecipes/processingRecipes.constants';
import { drawnStep } from '../../../utils/fields/drawnStep';
import { IMAGING_FILTERS } from '../../../utils/filters/filters.constants';
import { fieldState } from '../../../utils/fields/fieldState';
import FilterNumbers from '../FilterNumbers/FilterNumbers';
import StepField from '../StepField/StepField';
import styles from './StepFields.module.css';

/**
 * Props of an open step's body: the step itself and the edits its fields make.
 * `filters` are the mixed filters: the rows of its per-filter fields, the options of a `mixedOnly` choice.
 */
export type StepFieldsProps = {
    readonly step: Step;
    readonly filters: FilterId[];
    readonly measured: Record<FilterId, MeasuredRange>;
    readonly sigmaAvailable: boolean;
    /** The step draws nothing now: its number fields are disabled; a tip on its row's title says why. */
    readonly idle: boolean;
    /** The step is switched off: its fields show muted and stay editable, its values being kept. */
    readonly muted: boolean;
    readonly onField: (kind: StepKind, key: string, value: unknown) => void;
    readonly onFilterNumber: (
        filter: FilterId,
        field: keyof FilterNormalise,
        value?: number,
    ) => void;
};

function StepFields({
    step,
    filters,
    measured,
    sigmaAvailable,
    idle,
    muted,
    onField,
    onFilterNumber,
}: StepFieldsProps): ReactNode {
    const { kind } = step;
    // One handler for every field, so a memo'd StepField skips a tick that left its value alone.
    const onStepField = useCallback(
        (key: string, value: unknown) => onField(kind, key, value),
        [onField, kind],
    );
    const values = step as Record<string, unknown>;
    const drawn = drawnStep(step, sigmaAvailable) as Record<string, unknown>;
    const stateOf = (spec: FieldSpec) =>
        fieldState(
            spec,
            (key) => values[key],
            (key) => drawn[key],
            idle,
        );
    const mixedOnly = (spec: FieldSpec): FieldSpec =>
        spec.type === 'choice' && spec.mixedOnly
            ? {
                  ...spec,
                  // An option that names no filter ('mix') is offered wherever the step is.
                  options: spec.options.filter(
                      (o) =>
                          filters.includes(o.value as FilterId) ||
                          !IMAGING_FILTERS.some(({ id }) => id === o.value),
                  ),
              }
            : spec;
    const { fields, help } = STEP_REGISTRY[step.kind] as StepDef<StepKind>;
    const carried = fields.filter((spec) => spec.key in values && stateOf(spec) !== 'hidden');
    const perFilter = carried.filter(
        (spec): spec is Extract<FieldSpec, { type: 'filterNumbers' }> =>
            spec.type === 'filterNumbers',
    );
    return (
        <div className={cx(styles.root, muted && styles.muted)}>
            {help && <p className={styles.help}>{help}</p>}
            {carried.map((spec) =>
                spec.type === 'filterNumbers' ? null : (
                    <StepField
                        key={spec.key}
                        spec={mixedOnly(spec)}
                        value={values[spec.key]}
                        onChange={onStepField}
                        disabled={stateOf(spec) === 'disabled'}
                    />
                ),
            )}
            {perFilter.length > 0 && (
                <FilterNumbers
                    specs={perFilter}
                    filters={filters}
                    perFilter={values[perFilter[0].key] as Record<FilterId, FilterNormalise>}
                    measured={measured}
                    disabled={idle}
                    onChange={onFilterNumber}
                />
            )}
        </div>
    );
}

export default StepFields;
