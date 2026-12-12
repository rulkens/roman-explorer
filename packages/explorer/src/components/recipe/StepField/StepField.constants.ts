import type { SliderDisplayed } from '@roman-explorer/shared/@types/components/SliderDisplayed';

/** A log-scale field rides a slider over log10(value), so equal travel is an equal ratio. */
export const LOG_DISPLAYED: SliderDisplayed = {
    fromValue: (position) => 10 ** position,
    toValue: (value) => Math.log10(value),
};
export const LOG_SLIDER_STEPS = 200;
