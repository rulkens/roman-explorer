/**
 * What one gpu-check frame left at CHECK_TEXEL, read back from its targets (`groupOnce`).
 * `rgba` is the composite's rgba16float target; `softness` its r16float one.
 * `rgb` is the resolve's output (rgba32float, before the canvas's 8 bits).
 */
export type CompositeTexel = {
    rgba: number[];
    softness: number;
    rgb: number[];
};
