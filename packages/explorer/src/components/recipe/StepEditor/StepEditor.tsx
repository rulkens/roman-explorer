/**
 * StepEditor — the recipe's steps in run order: the fixed prep read-only, then each render step
 * from the registry with its summary. One row is open at a time; a field shows when the step
 * carries it, so the colour step's mode decides between swatches and a map.
 */

import { useState } from 'react';
import type { ReactNode } from 'react';
import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import type { FilterNormalise } from '@roman-explorer/shared/@types/recipe/FilterNormalise';
import type { Step } from '@roman-explorer/shared/@types/recipe/Step';
import type { StepKind } from '@roman-explorer/shared/@types/recipe/StepKind';
import Button from '@roman-explorer/shared/components/common/Button/Button';
import type { FieldSpec } from '../../../@types/recipe/FieldSpec';
import type { MeasuredRange } from '../../../@types/recipe/MeasuredRange';
import { PREP_ROWS, STEP_KINDS, STEP_REGISTRY } from '../../../recipes/recipes.constants';
import FilterColours from '../FilterColours/FilterColours';
import FilterNumbers from '../FilterNumbers/FilterNumbers';
import StepField from '../StepField/StepField';
import StepRow from '../StepRow/StepRow';
import {
    PREPARE_HEADING,
    RENDER_HEADING,
    RESET_STEP_LABEL,
    STEP_OFF_SUMMARY,
} from './StepEditor.constants';
import styles from './StepEditor.module.css';

export type StepEditorProps = {
    readonly steps: Step[];
    /** Per step in the recipe; a step it lacks is switched off. */
    readonly summaries: Partial<Record<StepKind, string>>;
    readonly filters: FilterId[];
    readonly measured: Record<FilterId, MeasuredRange>;
    readonly onEnable: (kind: StepKind, on: boolean) => void;
    readonly onField: (kind: StepKind, key: string, value: unknown) => void;
    readonly onFilterNumber: (
        filter: FilterId,
        field: keyof FilterNormalise,
        value?: number,
    ) => void;
    readonly onFilterColour: (filter: FilterId, colour: Vec3) => void;
    readonly onReset: (kind: StepKind) => void;
};

function StepEditor({
    steps,
    summaries,
    filters,
    measured,
    onEnable,
    onField,
    onFilterNumber,
    onFilterColour,
    onReset,
}: StepEditorProps): ReactNode {
    const [openKind, setOpenKind] = useState<StepKind | null>(null);

    function fields(step: Step): ReactNode {
        const values = step as Record<string, unknown>;
        const carried = STEP_REGISTRY[step.kind].fields.filter((spec) => spec.key in values);
        const perFilter = carried.filter(
            (spec): spec is Extract<FieldSpec, { type: 'filterNumbers' }> =>
                spec.type === 'filterNumbers',
        );
        return (
            <>
                {carried.map((spec) =>
                    spec.type === 'filterNumbers' ? null : spec.type === 'filterColours' ? (
                        <FilterColours
                            key={spec.key}
                            label={spec.label}
                            filters={filters}
                            colours={values[spec.key] as Record<FilterId, Vec3>}
                            onChange={onFilterColour}
                        />
                    ) : (
                        <StepField
                            key={spec.key}
                            spec={spec}
                            value={values[spec.key]}
                            onChange={(value) => onField(step.kind, spec.key, value)}
                        />
                    ),
                )}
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
            </>
        );
    }

    return (
        <div className={styles.root}>
            <h3 className={styles.heading}>{PREPARE_HEADING}</h3>
            {PREP_ROWS.map(({ label, summary }) => (
                <p key={label} className={styles.prep}>
                    <span>{label}</span>
                    <span className={styles.prepSummary}>{summary}</span>
                </p>
            ))}
            <h3 className={styles.heading}>{RENDER_HEADING}</h3>
            {STEP_KINDS.map((kind) => {
                const { label, required, fields: specs } = STEP_REGISTRY[kind];
                const step = steps.find((s) => s.kind === kind);
                const editable = step !== undefined && specs.length > 0;
                const open = editable && openKind === kind;
                return (
                    <StepRow
                        key={kind}
                        label={label}
                        summary={summaries[kind] ?? STEP_OFF_SUMMARY}
                        required={required}
                        enabled={step !== undefined}
                        open={open}
                        onToggle={editable ? () => setOpenKind(open ? null : kind) : undefined}
                        onEnable={(on) => onEnable(kind, on)}
                    >
                        {open && fields(step)}
                    </StepRow>
                );
            })}
        </div>
    );
}

export default StepEditor;
