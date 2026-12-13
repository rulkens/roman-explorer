/**
 * ExposureControls — the few step fields worth a slider on the panel itself. They are not
 * state of their own: each reads and writes the current processing recipe through the registry's FieldSpec.
 * Without σ a noise-mode processing recipe draws with Softness, so Softness shows and Sigmas says why it is off.
 */

import type { ReactNode } from 'react';
import type { Step } from '@roman-explorer/shared/@types/processingRecipe/Step';
import type { StepKind } from '@roman-explorer/shared/@types/processingRecipe/StepKind';
import {
    EXPOSURE_FIELDS,
    STEP_REGISTRY,
} from '../../../processingRecipes/processingRecipes.constants';
import { drawnStep } from '../../../utils/fields/drawnStep';
import { fieldState } from '../../../utils/fields/fieldState';
import { fieldValue } from '../../../utils/fields/fieldValue';
import StepField from '../../processingRecipe/StepField/StepField';
import styles from './ExposureControls.module.css';

/**
 * Props of the panel's exposure sliders: the current processing recipe's steps and a field writer.
 * `onChange` patches one param, named by its step `kind` and `key`.
 */
export type ExposureControlsProps = {
    readonly steps: Step[];
    readonly sigmaAvailable: boolean;
    readonly onChange: (kind: StepKind, key: string, value: unknown) => void;
};

function ExposureControls({ steps, sigmaAvailable, onChange }: ExposureControlsProps): ReactNode {
    const drawn = steps.map((step) => drawnStep(step, sigmaAvailable));
    return (
        <div className={styles.root}>
            {EXPOSURE_FIELDS.map(({ kind, key }) => {
                const spec = STEP_REGISTRY[kind].fields.find((field) => field.key === key);
                if (!spec) return null;
                const state = fieldState(
                    spec,
                    (field) => fieldValue(steps, kind, field),
                    (field) => fieldValue(drawn, kind, field),
                );
                return (
                    state !== 'hidden' && (
                        <StepField
                            key={`${kind}.${key}`}
                            spec={spec}
                            value={fieldValue(steps, kind, key)}
                            onChange={(value) => onChange(kind, key, value)}
                            disabled={state === 'disabled'}
                        />
                    )
                );
            })}
        </div>
    );
}

export default ExposureControls;
