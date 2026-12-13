/**
 * ExposureControls — the few step fields worth a slider on the panel itself. They are not
 * state of their own: each reads and writes the current recipe through the registry's FieldSpec.
 */

import type { ReactNode } from 'react';
import type { Step } from '@roman-explorer/shared/@types/recipe/Step';
import type { StepKind } from '@roman-explorer/shared/@types/recipe/StepKind';
import { EXPOSURE_FIELDS, STEP_REGISTRY } from '../../../recipes/recipes.constants';
import { fieldValue } from '../../../utils/recipe/fieldValue';
import StepField from '../../recipe/StepField/StepField';
import styles from './ExposureControls.module.css';

/**
 * Props of the panel's exposure sliders: the current recipe's steps and a field writer.
 * `onChange` patches one param, named by its step `kind` and `key`.
 */
export type ExposureControlsProps = {
    readonly steps: Step[];
    readonly onChange: (kind: StepKind, key: string, value: unknown) => void;
};

function ExposureControls({ steps, onChange }: ExposureControlsProps): ReactNode {
    return (
        <div className={styles.root}>
            {EXPOSURE_FIELDS.map(({ kind, key }) => {
                const spec = STEP_REGISTRY[kind].fields.find((field) => field.key === key);
                return (
                    spec && (
                        <StepField
                            key={`${kind}.${key}`}
                            spec={spec}
                            value={fieldValue(steps, kind, key)}
                            onChange={(value) => onChange(kind, key, value)}
                        />
                    )
                );
            })}
        </div>
    );
}

export default ExposureControls;
