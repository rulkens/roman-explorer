import type { StretchCurve } from './StretchCurve';

/** Tone curve in normalised units. */
export type StretchStep = {
    kind: 'stretch';
    curve: StretchCurve;
    black: number;
    white: number;
    softness: number;
};
