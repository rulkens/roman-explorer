/**
 * StepFields — an open step's body: a field for each registry spec the step carries, one table
 * for its per-filter numbers, and a reset. Which fields show follows the step's own keys, so
 * the colour step's mode decides between swatches and a map.
 */

import type { ReactNode } from 'react';
import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import type { FilterNormalise } from '@roman-explorer/shared/@types/recipe/FilterNormalise';
import type { Step } from '@roman-explorer/shared/@types/recipe/Step';
import type { StepKind } from '@roman-explorer/shared/@types/recipe/StepKind';
import Button from '@roman-explorer/shared/components/common/Button/Button';
import type { FieldSpec } from '../../../@types/recipe/FieldSpec';
import type { MeasuredRange } from '../../../@types/recipe/MeasuredRange';
import { STEP_REGISTRY } from '../../../recipes/recipes.constants';
import { drawnStep } from '../../../utils/fields/drawnStep';
import { fieldState } from '../../../utils/fields/fieldState';
import FilterColours from '../FilterColours/FilterColours';
import FilterNumbers from '../FilterNumbers/FilterNumbers';
import StepField from '../StepField/StepField';
import { RESET_STEP_LABEL } from './StepFields.constants';
import styles from './StepFields.module.css';

export type StepFieldsProps = {
    readonly step: Step;
    readonly filters: FilterId[];
    /** The filters that take a colour: `filters` less the luminance step's. */
    readonly hued: FilterId[];
    readonly measured: Record<FilterId, MeasuredRange>;
    readonly sigmaAvailable: boolean;
    /** Why the step draws nothing now: its number fields are disabled and this is said under them. */
    readonly idle: string | null;
    readonly onField: (kind: StepKind, key: string, value: unknown) => void;
    readonly onFilterNumber: (
        filter: FilterId,
        field: keyof FilterNormalise,
        value?: number,
    ) => void;
    readonly onFilterColour: (filter: FilterId, colour: Vec3) => void;
    readonly onReset: (kind: StepKind) => void;
};

function StepFields({
    step,
    filters,
    hued,
    measured,
    sigmaAvailable,
    idle,
    onField,
    onFilterNumber,
    onFilterColour,
    onReset,
}: StepFieldsProps): ReactNode {
    const values = step as Record<string, unknown>;
    const drawn = drawnStep(step, sigmaAvailable) as Record<string, unknown>;
    const stateOf = (spec: FieldSpec) =>
        fieldState(
            spec,
            (key) => values[key],
            (key) => drawn[key],
            idle !== null,
        );
    const carried = STEP_REGISTRY[step.kind].fields.filter(
        (spec) => spec.key in values && stateOf(spec) !== 'hidden',
    );
    const perFilter = carried.filter(
        (spec): spec is Extract<FieldSpec, { type: 'filterNumbers' }> =>
            spec.type === 'filterNumbers',
    );
    return (
        <div className={styles.root}>
            {carried.map((spec) =>
                spec.type === 'filterNumbers' ? null : spec.type === 'filterColours' ? (
                    <FilterColours
                        key={spec.key}
                        label={spec.label}
                        filters={hued}
                        colours={values[spec.key] as Record<FilterId, Vec3>}
                        onChange={onFilterColour}
                    />
                ) : (
                    <StepField
                        key={spec.key}
                        spec={spec}
                        value={values[spec.key]}
                        onChange={(value) => onField(step.kind, spec.key, value)}
                        disabled={stateOf(spec) === 'disabled'}
                    />
                ),
            )}
            {idle !== null && <p className={styles.note}>{idle}</p>}
            {perFilter.length > 0 && (
                <FilterNumbers
                    specs={perFilter}
                    filters={filters}
                    perFilter={values[perFilter[0].key] as Record<FilterId, FilterNormalise>}
                    measured={measured}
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
