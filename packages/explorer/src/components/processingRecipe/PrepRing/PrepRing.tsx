/**
 * PrepRing — one Prepare step's progress ring with its tip: the step's text, as a tooltip
 * and as the ring's screen-reader value. The text is built once, here.
 */

import { memo } from 'react';
import type { ReactNode } from 'react';
import CompactInfoTip from '@roman-explorer/shared/components/common/CompactInfoTip/CompactInfoTip';
import ProgressRing from '@roman-explorer/shared/components/common/ProgressRing/ProgressRing';
import type { PrepStageProgress } from '../../../@types/levels/build/PrepStageProgress';
import { prepTipText } from '../../../utils/levels/build/prepTipText';

/**
 * Props of one Prepare step's ring: the step's `progress`
 * and its `name`.
 */
export type PrepRingProps = {
    readonly progress: PrepStageProgress;
    /** The step's label, the ring's accessible name. */
    readonly name: string;
};

function PrepRing({ progress, name }: PrepRingProps): ReactNode {
    const text = prepTipText(progress);
    return (
        <CompactInfoTip label={text} align="start">
            <ProgressRing
                fraction={progress.fraction}
                status={progress.status}
                name={name}
                label={text}
            />
        </CompactInfoTip>
    );
}

export default memo(PrepRing);
