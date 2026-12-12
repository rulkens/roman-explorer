import type { RefObject } from 'react';
import type { SliderDisplayed } from './SliderDisplayed';

export type SliderTextEditArgs = {
    readonly value: number;
    readonly min: number;
    readonly max: number;
    readonly step: number;
    readonly onChange: (value: number) => void;
    readonly displayed: SliderDisplayed | undefined;
    readonly sliderRef: RefObject<HTMLElement | null>;
};
