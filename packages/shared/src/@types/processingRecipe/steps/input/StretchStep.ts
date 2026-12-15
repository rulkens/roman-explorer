/**
 * ProcessingRecipe step that applies a tone curve to the normalised values.
 * `black`, `white` and `softness` are in normalised units (0–1).
 * `soften` picks whether `softness` is a fixed knee or `noiseSigmas` of local noise.
 * `exposure` is in stops: every filter's normalised signal is scaled by 2^exposure before the curve, `white` staying
 * the clip.
 */
export type StretchStep = {
    kind: 'stretch';
    curve: 'asinh' | 'linear' | 'log';
    exposure: number;
    black: number;
    white: number;
    softness: number;
    soften: 'fixed' | 'noise';
    noiseSigmas: number;
};
