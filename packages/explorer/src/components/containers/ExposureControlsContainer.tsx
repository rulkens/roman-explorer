import { memo } from 'react';
import type { ReactNode } from 'react';
import type { StepKind } from '@roman-explorer/shared/@types/recipe/StepKind';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { stepPatched } from '../../store/recipe/actions';
import { selectSigmaAvailable } from '../../store/mosaic/selectors';
import { selectCurrentRecipe } from '../../store/recipe/selectors/selectCurrentRecipe';
import ExposureControls from '../AreaPanel/ExposureControls/ExposureControls';

function ExposureControlsContainer(): ReactNode {
    const dispatch = useAppDispatch();
    const { steps } = useAppSelector(selectCurrentRecipe);
    const sigmaAvailable = useAppSelector(selectSigmaAvailable);
    function onChange(kind: StepKind, key: string, value: unknown) {
        dispatch(stepPatched({ kind, patch: { [key]: value } }));
    }
    return <ExposureControls steps={steps} sigmaAvailable={sigmaAvailable} onChange={onChange} />;
}

export default memo(ExposureControlsContainer);
