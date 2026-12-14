/**
 * What one gpu-check frame left at CHECK_TEXEL, read back from its targets (`groupOnce`).
 * `rgba` is the composite's rgba16float target; `softness` its r16float one; `luminance` the luminance target's rgba.
 * `linear` is the resolve's display-linear rgb (rgba16float).
 * `rgb` is the output pass's (rgba32float, before the canvas's 8 bits).
 */
export type CompositeTexel = {
    rgba: number[];
    softness: number;
    luminance: number[];
    linear: number[];
    rgb: number[];
};
