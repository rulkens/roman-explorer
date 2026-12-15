/**
 * PrepStepRows — the step editor's fixed Prepare rows, always on, each with its progress ring while the
 * area has one. Memo'd: they change with the builds, not with the recipe a slider is editing.
 */

import { memo } from 'react';
import type { ReactNode } from 'react';
import { BUILD_STAGES } from '@roman-explorer/data/devServer/levels.constants';
import type { PrepStageProgress } from '../../../@types/levels/build/PrepStageProgress';
import { PREP_LABELS } from '../../../processingRecipes/processingRecipes.constants';
import PrepRing from '../PrepRing/PrepRing';
import StepRow from '../StepRow/StepRow';

/**
 * Props of the Prepare rows: the selected area's progress per Prepare step,
 * null where nothing is prepared for it (no rings).
 */
export type PrepStepRowsProps = {
    readonly prepStages: PrepStageProgress[] | null;
};

function PrepStepRows({ prepStages }: PrepStepRowsProps): ReactNode {
    return BUILD_STAGES.map((stage) => {
        const progress = prepStages?.find((p) => p.stage === stage);
        return (
            <StepRow
                key={stage}
                label={PREP_LABELS[stage]}
                enabled
                open={false}
                lead={progress && <PrepRing progress={progress} name={PREP_LABELS[stage]} />}
            />
        );
    });
}

export default memo(PrepStepRows);
