/**
 * RenderStepRow — one render step's row in the step editor, with its fields while it has any.
 * Memo'd: a slider tick changes one step object, so only that step's row re-renders; the editor
 * passes its handlers by kind, so they keep their identity across edits.
 */

import { memo } from 'react';
import type { ReactNode } from 'react';
import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { FilterNormalise } from '@roman-explorer/shared/@types/processingRecipe/FilterNormalise';
import type { ProcessingRecipe } from '@roman-explorer/shared/@types/processingRecipe/ProcessingRecipe';
import type { Step } from '@roman-explorer/shared/@types/processingRecipe/Step';
import type { StepKind } from '@roman-explorer/shared/@types/processingRecipe/StepKind';
import type { MeasuredRange } from '../../../@types/processingRecipe/MeasuredRange';
import { STEP_REGISTRY } from '../../../processingRecipes/processingRecipes.constants';
import { stepChanged } from '../../../utils/processingRecipe/steps/stepChanged';
import StepFields from '../StepFields/StepFields';
import StepRow from '../StepRow/StepRow';

/**
 * Props of one render step's row: its `kind`, the recipe's `step` of that kind (absent when the
 * recipe lacks it: nothing to edit) and whether the editor has it open.
 */
export type RenderStepRowProps = {
    readonly kind: StepKind;
    readonly step: Step | undefined;
    readonly open: boolean;
    /** Why the step, though on, draws nothing now. */
    readonly idleNote: string | undefined;
    /** The processing recipe the step came from: a reset returns to it. */
    readonly source: ProcessingRecipe | undefined;
    readonly filters: FilterId[];
    readonly measured: Record<FilterId, MeasuredRange>;
    readonly sigmaAvailable: boolean;
    /** Opens a row, or closes them all with null. */
    readonly onOpen: (kind: StepKind | null) => void;
    readonly onEnable: (kind: StepKind, on: boolean) => void;
    readonly onReset: (kind: StepKind) => void;
    readonly onField: (kind: StepKind, key: string, value: unknown) => void;
    readonly onFilterNumber: (
        filter: FilterId,
        field: keyof FilterNormalise,
        value?: number,
    ) => void;
};

function RenderStepRow({
    kind,
    step,
    open: opened,
    idleNote,
    source,
    filters,
    measured,
    sigmaAvailable,
    onOpen,
    onEnable,
    onReset,
    onField,
    onFilterNumber,
}: RenderStepRowProps): ReactNode {
    const { label, required, fields: specs } = STEP_REGISTRY[kind];
    const enabled = step?.enabled ?? false;
    const editable = step !== undefined && specs.length > 0;
    const open = editable && opened;
    return (
        <StepRow
            label={label}
            enabled={enabled}
            open={open}
            idleNote={idleNote}
            onToggle={editable ? () => onOpen(open ? null : kind) : undefined}
            onEnable={required ? undefined : (on) => onEnable(kind, on)}
            onReset={specs.length > 0 ? () => onReset(kind) : undefined}
            changed={step !== undefined && stepChanged(step, source)}
        >
            {editable && (
                <StepFields
                    step={step}
                    filters={filters}
                    measured={measured}
                    sigmaAvailable={sigmaAvailable}
                    idle={idleNote !== undefined}
                    muted={!enabled}
                    onField={onField}
                    onFilterNumber={onFilterNumber}
                />
            )}
        </StepRow>
    );
}

export default memo(RenderStepRow);
