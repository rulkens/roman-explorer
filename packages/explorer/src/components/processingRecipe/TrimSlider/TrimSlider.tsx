/**
 * TrimSlider — a slider about a neutral value: the value reads signed, a tick on the pill's edges marks the neutral,
 * and a double-click returns to it. The look's trims and Exposure ride it; the Slider stays the one drag and key
 * surface.
 */

import type { CSSProperties, ReactNode } from 'react';
import Slider from '@roman-explorer/shared/components/common/Slider/Slider';
import { formatTrim } from '../../../utils/processingRecipe/editor/formatTrim';
import styles from './TrimSlider.module.css';

/**
 * Props of a trim slider: a Slider's range and value, plus the `neutral` its tick marks and a double-click
 * restores; the value shows as its signed offset from it, then `unit`.
 */
export type TrimSliderProps = {
    readonly label: string;
    readonly value: number;
    readonly min: number;
    readonly max: number;
    readonly step: number;
    readonly neutral: number;
    readonly unit?: string;
    readonly onChange: (value: number) => void;
    readonly disabled?: boolean;
};

function TrimSlider({
    label,
    value,
    min,
    max,
    step,
    neutral,
    unit = '',
    onChange,
    disabled = false,
}: TrimSliderProps): ReactNode {
    const at = ((neutral - min) / (max - min || 1)) * 100;
    return (
        <div
            className={styles.root}
            style={{ '--neutral': at } as CSSProperties}
            onDoubleClick={() => !disabled && value !== neutral && onChange(neutral)}
        >
            <Slider
                label={label}
                value={value}
                min={min}
                max={max}
                step={step}
                format={(v) => `${formatTrim(v, neutral, step)}${unit}`}
                onChange={onChange}
                disabled={disabled}
            />
        </div>
    );
}

export default TrimSlider;
