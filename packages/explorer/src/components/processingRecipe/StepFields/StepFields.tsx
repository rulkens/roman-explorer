/**
 * StepFields — an open step's body: a field for each registry spec the step carries, one table
 * for its per-filter numbers, and a reset. Which fields show follows the step's own keys, so
 * the colour step's mode decides whether a map shows.
 */

import type { ReactNode } from 'react';
import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { FilterNormalise } from '@roman-explorer/shared/@types/processingRecipe/FilterNormalise';
import type { Step } from '@roman-explorer/shared/@types/processingRecipe/Step';
import type { StepKind } from '@roman-explorer/shared/@types/processingRecipe/StepKind';
import Button from '@roman-explorer/shared/components/common/Button/Button';
import type { StepDef } from '../../../@types/processingRecipe/StepDef';
import type { FieldSpec } from '../../../@types/processingRecipe/editor/FieldSpec';
import type { MeasuredRange } from '../../../@types/processingRecipe/MeasuredRange';
import { STEP_REGISTRY } from '../../../processingRecipes/processingRecipes.constants';
import { drawnStep } from '../../../utils/fields/drawnStep';
import { fieldState } from '../../../utils/fields/fieldState';
import { choiceConflicts } from '../../../utils/processingRecipe/editor/choiceConflicts';
import FilterNumbers from '../FilterNumbers/FilterNumbers';
import StepField from '../StepField/StepField';
import { RESET_STEP_LABEL } from './StepFields.constants';
import styles from './StepFields.module.css';

/**
 * Props of an open step's body: the step itself and the edits its fields make.
 * `filters` are the mixed filters, the rows of its per-filter fields.
 */
export type StepFieldsProps = {
    readonly step: Step;
    /** All the processing recipe's steps, for the options a cross-step rule blocks. */
    readonly steps: Step[];
    readonly filters: FilterId[];
    readonly measured: Record<FilterId, MeasuredRange>;
    readonly sigmaAvailable: boolean;
    /** The step draws nothing now: its number fields are disabled; its summary says why. */
    readonly idle: boolean;
    readonly onField: (kind: StepKind, key: string, value: unknown) => void;
    readonly onFilterNumber: (
        filter: FilterId,
        field: keyof FilterNormalise,
        value?: number,
    ) => void;
    readonly onReset: (kind: StepKind) => void;
};

function StepFields({
    step,
    steps,
    filters,
    measured,
    sigmaAvailable,
    idle,
    onField,
    onFilterNumber,
    onReset,
}: StepFieldsProps): ReactNode {
    const values = step as Record<string, unknown>;
    const drawn = drawnStep(step, sigmaAvailable) as Record<string, unknown>;
    const stateOf = (spec: FieldSpec) =>
        fieldState(
            spec,
            (key) => values[key],
            (key) => drawn[key],
            idle,
        );
    const { fields, help } = STEP_REGISTRY[step.kind] as StepDef<StepKind>;
    const carried = fields.filter((spec) => spec.key in values && stateOf(spec) !== 'hidden');
    const perFilter = carried.filter(
        (spec): spec is Extract<FieldSpec, { type: 'filterNumbers' }> =>
            spec.type === 'filterNumbers',
    );
    return (
        <div className={styles.root}>
            {help && <p className={styles.help}>{help}</p>}
            {carried.map((spec) =>
                spec.type === 'filterNumbers' ? null : (
                    <StepField
                        key={spec.key}
                        spec={spec}
                        value={values[spec.key]}
                        onChange={(value) => onField(step.kind, spec.key, value)}
                        disabled={stateOf(spec) === 'disabled'}
                        blocked={choiceConflicts(steps, step.kind, spec)}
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
            <Button variant="ghost" className={styles.reset} onClick={() => onReset(step.kind)}>
                {RESET_STEP_LABEL}
            </Button>
        </div>
    );
}

export default StepFields;
