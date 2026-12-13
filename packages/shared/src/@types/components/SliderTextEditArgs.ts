import type { RefObject } from 'react';
import type { SliderDisplayed } from './SliderDisplayed';

/**
 * What Slider passes `useSliderTextEdit`: its value, range, snap step and change handler.
 * With `displayed`, the box's text is in shown units; range and snap still apply to `value`.
 * `sliderRef` is the pill that takes focus back after Enter or Escape.
 */
export type SliderTextEditArgs = {
    readonly value: number;
    readonly min: number;
    readonly max: number;
    readonly step: number;
    readonly onChange: (value: number) => void;
    readonly displayed: SliderDisplayed | undefined;
    readonly sliderRef: RefObject<HTMLElement | null>;
};
