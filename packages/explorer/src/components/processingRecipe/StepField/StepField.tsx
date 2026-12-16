/**
 * StepField — one editable field of a processing recipe step, drawn from its FieldSpec.
 * CurveField draws the curve; the per-filter mix types are drawn by the editor itself.
 * A disabled number field says why in a tip on its slider (`disabledNote`), an enabled one its unit (`hint`); a trim
 * (`neutral`) rides a TrimSlider. A choice whose value is not among the options offered says so in a tip on its closed
 * control (`unlistedNote`).
 */

import { memo, useId } from 'react';
import type { ReactNode } from 'react';
import CompactInfoTip from '@roman-explorer/shared/components/common/CompactInfoTip/CompactInfoTip';
import Select from '@roman-explorer/shared/components/common/Select/Select';
import Slider from '@roman-explorer/shared/components/common/Slider/Slider';
import type { FieldSpec } from '../../../@types/processingRecipe/editor/FieldSpec';
import CurveField from '../CurveField/CurveField';
import TrimSlider from '../TrimSlider/TrimSlider';
import { toThreeSignificant } from '../../../utils/processingRecipe/editor/toThreeSignificant';
import { LOG_DISPLAYED, LOG_SLIDER_STEPS } from './StepField.constants';
import styles from './StepField.module.css';

/**
 * Props of one step field, drawn by its FieldSpec's type.
 * `value` is the step's current param; a number spec given a non-number draws nothing.
 * `onChange` gets the spec's key with the value, so the editor's one handler serves every field;
 * a log-scale number reaches it rounded to three significant figures.
 */
export type StepFieldProps = {
    readonly spec: FieldSpec;
    readonly value: unknown;
    readonly onChange: (key: string, value: unknown) => void;
    readonly disabled?: boolean;
};

function StepField({
    spec,
    value,
    onChange: onKeyChange,
    disabled = false,
}: StepFieldProps): ReactNode {
    const selectId = useId();
    const onChange = (next: unknown) => onKeyChange(spec.key, next);
    if (spec.type === 'choice') {
        const chosen = String(value);
        const listed = spec.options.some((option) => option.value === chosen);
        const note = listed
            ? undefined
            : spec.unlistedNote?.(
                  chosen,
                  spec.options.map((option) => option.value),
              );
        const select = (
            <Select
                id={selectId}
                value={chosen}
                options={spec.options.map((option) => option.value)}
                labels={Object.fromEntries(spec.options.map((o) => [o.value, o.label]))}
                hints={Object.fromEntries(spec.options.map((o) => [o.value, o.hint]))}
                onChange={onChange}
            />
        );
        return (
            <div className={styles.root}>
                <label className={styles.label} htmlFor={selectId}>
                    {spec.label}
                </label>
                {note ? (
                    <CompactInfoTip label={note} align="end">
                        {select}
                    </CompactInfoTip>
                ) : (
                    select
                )}
            </div>
        );
    }
    if (spec.type === 'curve') {
        return Array.isArray(value) ? (
            <CurveField label={spec.label} curve={value} onChange={onChange} />
        ) : null;
    }
    if (spec.type !== 'number' || typeof value !== 'number') return null;
    const min = Math.log10(spec.min);
    const max = Math.log10(spec.max);
    const slider =
        spec.neutral !== undefined ? (
            <TrimSlider
                label={spec.label}
                value={value}
                min={spec.min}
                max={spec.max}
                step={spec.step}
                neutral={spec.neutral}
                unit={spec.unit}
                onChange={onChange}
                disabled={disabled}
            />
        ) : spec.scale === 'linear' ? (
            <Slider
                label={spec.label}
                value={value}
                min={spec.min}
                max={spec.max}
                step={spec.step}
                format={spec.unit ? (v) => `${v}${spec.unit}` : undefined}
                onChange={onChange}
                disabled={disabled}
            />
        ) : (
            <Slider
                label={spec.label}
                value={Math.log10(value)}
                min={min}
                max={max}
                step={(max - min) / LOG_SLIDER_STEPS}
                format={(position) => `${toThreeSignificant(10 ** position)}${spec.unit ?? ''}`}
                displayed={LOG_DISPLAYED}
                onChange={(position) => onChange(toThreeSignificant(10 ** position))}
                disabled={disabled}
            />
        );
    const note = disabled ? spec.disabledNote : spec.hint;
    if (!note) return slider;
    return (
        <CompactInfoTip label={note} align="start">
            {slider}
        </CompactInfoTip>
    );
}

export default memo(StepField);
