import { memo, useMemo } from 'react';
import type { ReactNode } from 'react';
import type { StepKind } from '@roman-explorer/shared/@types/recipe/StepKind';
import type { MixLayer } from '@roman-explorer/shared/@types/recipe/MixLayer';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { stepPatched } from '../../store/recipe/actions';
import { selectSigmas } from '../../store/mosaic/selectors';
import { selectCurrentRecipe } from '../../store/recipe/selectors/selectCurrentRecipe';
import { everyFilterHasSigma } from '../../utils/levels/everyFilterHasSigma';
import ExposureControls from '../AreaPanel/ExposureControls/ExposureControls';

/**
 * Props of the container that wires the exposure controls to the current recipe's steps.
 * `mix` is the area's effective mix: noise softening draws only when each of its filters has a σ.
 */
export type ExposureControlsContainerProps = {
    readonly mix: MixLayer[];
};

function ExposureControlsContainer({ mix }: ExposureControlsContainerProps): ReactNode {
    const dispatch = useAppDispatch();
    const { steps } = useAppSelector(selectCurrentRecipe);
    const sigmas = useAppSelector(selectSigmas);
    const sigmaAvailable = useMemo(
        () =>
            everyFilterHasSigma(
                sigmas,
                mix.map((layer) => layer.filter),
            ),
        [sigmas, mix],
    );
    function onChange(kind: StepKind, key: string, value: unknown) {
        dispatch(stepPatched({ kind, patch: { [key]: value } }));
    }
    return <ExposureControls steps={steps} sigmaAvailable={sigmaAvailable} onChange={onChange} />;
}

export default memo(ExposureControlsContainer);
