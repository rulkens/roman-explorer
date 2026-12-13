import type { ReactNode } from 'react';
import Slider from '@roman-explorer/shared/components/common/Slider/Slider';
import { OPACITY_LABEL, OPACITY_STEP } from '../AreaPanel.constants';

/**
 * Props of the area panel's mosaic opacity slider.
 * `opacity` is 0–1; the slider shows it as a percentage.
 */
export type OpacitySliderProps = {
    readonly opacity: number;
    readonly onChange: (opacity: number) => void;
};

function OpacitySlider({ opacity, onChange }: OpacitySliderProps): ReactNode {
    return (
        <Slider
            label={OPACITY_LABEL}
            value={opacity}
            min={0}
            max={1}
            step={OPACITY_STEP}
            onChange={onChange}
            format={(value) => `${Math.round(value * 100)}%`}
        />
    );
}

export default OpacitySlider;
