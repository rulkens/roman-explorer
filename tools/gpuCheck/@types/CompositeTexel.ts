/** One frame at CHECK_TEXEL: `rgba` the composite's rgba16float target, `softness` its r16float one, `rgb` the
 * resolve's output (rgba32float, before the canvas's 8 bits). */
export type CompositeTexel = {
    rgba: number[];
    softness: number;
    rgb: number[];
};
