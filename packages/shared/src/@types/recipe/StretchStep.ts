import type { StretchCurve } from './StretchCurve';

/**
 * Recipe step that applies a tone curve to the normalised values.
 * `black`, `white` and `softness` are in normalised units (0–1).
 */
export type StretchStep = {
    kind: 'stretch';
    curve: StretchCurve;
    black: number;
    white: number;
    softness: number;
};
