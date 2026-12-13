/**
 * StepEditor — the recipe's steps in run order: the fixed prep read-only, then each render step
 * from the registry with its summary. One row is open at a time, showing that step's fields.
 */

import { useState } from 'react';
import type { ReactNode } from 'react';
import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import type { FilterNormalise } from '@roman-explorer/shared/@types/recipe/FilterNormalise';
import type { Step } from '@roman-explorer/shared/@types/recipe/Step';
import type { StepKind } from '@roman-explorer/shared/@types/recipe/StepKind';
import type { MeasuredRange } from '../../../@types/recipe/MeasuredRange';
import { PREP_ROWS, STEP_KINDS, STEP_REGISTRY } from '../../../recipes/recipes.constants';
import StepFields from '../StepFields/StepFields';
import StepRow from '../StepRow/StepRow';
import { PREPARE_HEADING, RENDER_HEADING, STEP_OFF_SUMMARY } from './StepEditor.constants';
import styles from './StepEditor.module.css';

export type StepEditorProps = {
    readonly steps: Step[];
    /** Per step in the recipe; a step it lacks is switched off. */
    readonly summaries: Partial<Record<StepKind, string>>;
    readonly filters: FilterId[];
    /** The filters that take a colour: `filters` less the luminance step's. */
    readonly hued: FilterId[];
    readonly measured: Record<FilterId, MeasuredRange>;
    readonly sigmaAvailable: boolean;
    /** Why an enabled step draws nothing now, per kind (its summary says so); a kind it lacks draws. */
    readonly idles: Partial<Record<StepKind, string>>;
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
    hued,
    measured,
    sigmaAvailable,
    idles,
    onEnable,
    onField,
    onFilterNumber,
    onFilterColour,
    onReset,
}: StepEditorProps): ReactNode {
    const [openKind, setOpenKind] = useState<StepKind | null>(null);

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
                        {open && (
                            <StepFields
                                step={step}
                                filters={filters}
                                hued={hued}
                                measured={measured}
                                sigmaAvailable={sigmaAvailable}
                                idle={idles[kind] !== undefined}
                                onField={onField}
                                onFilterNumber={onFilterNumber}
                                onFilterColour={onFilterColour}
                                onReset={onReset}
                            />
                        )}
                    </StepRow>
                );
            })}
        </div>
    );
}

export default StepEditor;
