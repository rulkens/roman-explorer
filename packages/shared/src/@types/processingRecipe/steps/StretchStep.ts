/**
 * ProcessingRecipe step that applies a tone curve to the normalised values.
 * `black`, `white` and `softness` are in normalised units (0–1).
 * `soften` picks whether `softness` is a fixed knee or `noiseSigmas` of local noise.
 */
export type StretchStep = {
    kind: 'stretch';
    curve: 'asinh' | 'linear' | 'log';
    black: number;
    white: number;
    softness: number;
    soften: 'fixed' | 'noise';
    noiseSigmas: number;
};
