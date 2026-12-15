import { memo, useCallback } from 'react';
import type { ReactNode } from 'react';
import { useAppDispatch, useAppSelector } from '../../../store/@global/hooks';
import { selectAreaMessageKind } from '../../../store/@global/selectors/selectAreaMessageKind';
import { selectAreaMixEmpty } from '../../../store/@global/selectors/selectAreaMixEmpty';
import { selectAreaSkycellCount } from '../../../store/@global/selectors/selectAreaSkycellCount';
import { selectAreaPanelShown } from '../../../store/@global/selectors/selectAreaPanelShown';
import { selectGpuMissing } from '../../../store/mosaic/selectors/selectGpuMissing';
import { selectionCleared } from '../../../store/selection/actions';
import AreaPanel from '../../AreaPanel/AreaPanel';
import ExportSectionContainer from './ExportSectionContainer';
import FilterChartContainer from './FilterChartContainer';
import MosaicStatusContainer from './MosaicStatusContainer';
import ProcessingRecipeRowContainer from './ProcessingRecipeRowContainer';
import StepEditorContainer from './StepEditorContainer';

function AreaPanelContainer(): ReactNode {
    const dispatch = useAppDispatch();
    const shown = useAppSelector(selectAreaPanelShown);
    const kind = useAppSelector(selectAreaMessageKind);
    const skycellCount = useAppSelector(selectAreaSkycellCount);
    const gpuMissing = useAppSelector(selectGpuMissing);
    const mixEmpty = useAppSelector(selectAreaMixEmpty);
    const onClose = useCallback(() => dispatch(selectionCleared()), [dispatch]);
    if (!shown) return null;

    return (
        <AreaPanel
            kind={kind}
            skycellCount={skycellCount}
            gpuMissing={gpuMissing}
            mixEmpty={mixEmpty}
            preset={<ProcessingRecipeRowContainer />}
            chart={<FilterChartContainer />}
            steps={<StepEditorContainer />}
            exportSection={<ExportSectionContainer />}
            status={<MosaicStatusContainer />}
            onClose={onClose}
        />
    );
}

export default memo(AreaPanelContainer);
