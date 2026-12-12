/** Tone curve in normalised units; `soften` picks whether `softness` is a fixed knee or `noiseSigmas` of local noise. */
export type StretchStep = {
    kind: 'stretch';
    curve: 'asinh' | 'linear' | 'log';
    black: number;
    white: number;
    softness: number;
    soften: 'fixed' | 'noise';
    noiseSigmas: number;
};
