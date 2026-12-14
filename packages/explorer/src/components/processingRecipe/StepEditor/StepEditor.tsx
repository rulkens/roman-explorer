/**
 * StepEditor — the processing recipe's steps in run order: the fixed prep, always on, then each render step
 * from the registry, less those the recipe makes inert (`hidden`). One row is open at a time, showing that step's
 * fields; a step switched off opens too, its fields muted, so it can be set up before it is switched on.
 */

import { useState } from 'react';
import type { ReactNode } from 'react';
import { BUILD_STAGES } from '@roman-explorer/data/devServer/levels.constants';
import CompactInfoTip from '@roman-explorer/shared/components/common/CompactInfoTip/CompactInfoTip';
import ProgressRing from '@roman-explorer/shared/components/common/ProgressRing/ProgressRing';
import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { ProcessingRecipe } from '@roman-explorer/shared/@types/processingRecipe/ProcessingRecipe';
import type { FilterNormalise } from '@roman-explorer/shared/@types/processingRecipe/FilterNormalise';
import type { Step } from '@roman-explorer/shared/@types/processingRecipe/Step';
import type { StepKind } from '@roman-explorer/shared/@types/processingRecipe/StepKind';
import type { PrepStageProgress } from '../../../@types/levels/build/PrepStageProgress';
import type { MeasuredRange } from '../../../@types/processingRecipe/MeasuredRange';
import {
    PREP_LABELS,
    STEP_KINDS,
    STEP_REGISTRY,
} from '../../../processingRecipes/processingRecipes.constants';
import { prepTipText } from '../../../utils/levels/prepTipText';
import { stepChanged } from '../../../utils/processingRecipe/steps/stepChanged';
import StepFields from '../StepFields/StepFields';
import StepRow from '../StepRow/StepRow';
import { PREPARE_HEADING, RENDER_HEADING } from './StepEditor.constants';
import styles from './StepEditor.module.css';

/**
 * Props of the step editor: the current processing recipe's steps and the edits it can make.
 * `filters` and `measured` feed the per-filter fields of an open step.
 */
export type StepEditorProps = {
    readonly steps: Step[];
    /** The processing recipe the steps came from: a step's reset returns to it. */
    readonly source: ProcessingRecipe | undefined;
    readonly filters: FilterId[];
    readonly measured: Record<FilterId, MeasuredRange>;
    readonly sigmaAvailable: boolean;
    /** Why an enabled step draws nothing now, per kind (a tip on its row's title says so); a kind it lacks draws. */
    readonly idles: Partial<Record<StepKind, string>>;
    /** Steps the recipe makes inert (a colour map's Combine, Luminance, Balance): no row, their values kept. */
    readonly hidden: StepKind[];
    /** The selected area's progress per Prepare step; null where nothing is prepared for it: no rings. */
    readonly prepStages: PrepStageProgress[] | null;
    readonly onEnable: (kind: StepKind, on: boolean) => void;
    readonly onField: (kind: StepKind, key: string, value: unknown) => void;
    readonly onFilterNumber: (
        filter: FilterId,
        field: keyof FilterNormalise,
        value?: number,
    ) => void;
    readonly onReset: (kind: StepKind) => void;
};

function StepEditor({
    steps,
    source,
    filters,
    measured,
    sigmaAvailable,
    idles,
    hidden,
    prepStages,
    onEnable,
    onField,
    onFilterNumber,
    onReset,
}: StepEditorProps): ReactNode {
    const [openKind, setOpenKind] = useState<StepKind | null>(null);

    return (
        <div className={styles.root}>
            <h3 className={styles.heading}>
                <span className={styles.headingText}>{PREPARE_HEADING}</span>
            </h3>
            {BUILD_STAGES.map((stage) => {
                const progress = prepStages?.find((p) => p.stage === stage);
                const text = progress && prepTipText(progress);
                return (
                    <StepRow
                        key={stage}
                        label={PREP_LABELS[stage]}
                        enabled
                        open={false}
                        lead={
                            progress && (
                                <CompactInfoTip label={text} align="start">
                                    <ProgressRing
                                        fraction={progress.fraction}
                                        status={progress.status}
                                        label={text ?? ''}
                                    />
                                </CompactInfoTip>
                            )
                        }
                    />
                );
            })}
            <h3 className={styles.heading}>
                <span className={styles.headingText}>{RENDER_HEADING}</span>
            </h3>
            {STEP_KINDS.filter((kind) => !hidden.includes(kind)).map((kind) => {
                const { label, required, fields: specs } = STEP_REGISTRY[kind];
                const step = steps.find((s) => s.kind === kind);
                const enabled = step?.enabled ?? false;
                const editable = step !== undefined && specs.length > 0;
                const open = editable && openKind === kind;
                return (
                    <StepRow
                        key={kind}
                        label={label}
                        enabled={enabled}
                        open={open}
                        idleNote={idles[kind]}
                        onToggle={editable ? () => setOpenKind(open ? null : kind) : undefined}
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
                                idle={idles[kind] !== undefined}
                                muted={!enabled}
                                onField={onField}
                                onFilterNumber={onFilterNumber}
                            />
                        )}
                    </StepRow>
                );
            })}
        </div>
    );
}

export default StepEditor;
