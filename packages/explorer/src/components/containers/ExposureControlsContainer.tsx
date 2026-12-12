import { memo, useCallback } from 'react';
import type { ReactNode } from 'react';
import type { StepKind } from '@roman-explorer/shared/@types/recipe/StepKind';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { stepPatched } from '../../store/recipe/actions';
import { selectCurrentRecipe } from '../../store/recipe/selectors';
import ExposureControls from '../AreaPanel/ExposureControls/ExposureControls';

function ExposureControlsContainer(): ReactNode {
    const dispatch = useAppDispatch();
    const { steps } = useAppSelector(selectCurrentRecipe);
    const onChange = useCallback(
        (kind: StepKind, key: string, value: unknown) =>
            dispatch(stepPatched({ kind, patch: { [key]: value } })),
        [dispatch],
    );
    return <ExposureControls steps={steps} onChange={onChange} />;
}

export default memo(ExposureControlsContainer);
